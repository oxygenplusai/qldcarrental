import { PaymentEnvironment, PaymentProvider, Prisma } from "@prisma/client"
import type Stripe from "stripe"
import { logPaymentEvent } from "../payment-logging"
import { prisma } from "../prisma"
import { checkoutCustomerDetailsSchema } from "../validation/checkout-session"
import { runSerializableTransaction } from "./coupons"
import {
  dispatchPaymentConfirmationEmails,
  processPaymentConfirmation,
  type PaymentConfirmationDataStore,
  type PaymentConfirmationSession,
  type ProviderPaymentUpdate,
} from "./payment-confirmation"
import {
  finalizeCouponForPaymentOutcome,
  getNextCheckoutPaymentState,
  type PaymentOutcome,
} from "./payment-state"

const supportedStripeCheckoutEvents = new Set([
  "checkout.session.completed",
  "checkout.session.async_payment_succeeded",
  "checkout.session.async_payment_failed",
  "checkout.session.expired",
])
const webhookClaimLeaseMs = 5 * 60 * 1_000

interface StripeWebhookContext {
  eventId: string
  eventType: string
  environment: PaymentEnvironment
  checkoutId: string | null
  checkoutPublicId: string | null
  checkoutInternalId: string | null
  confirmationNumber: string | null
  paymentIntentId: string | null
}

interface ProcessStripeWebhookDependencies {
  dataStore?: PaymentConfirmationDataStore
  confirmationEmailSender?: (sessionId: string) => Promise<unknown>
  logger?: StripeWebhookLogger
}

type StripeWebhookLogger = Pick<Console, "error"> & Partial<Pick<Console, "info">>

export async function processStripeWebhook(
  event: Stripe.Event,
  dependencies: ProcessStripeWebhookDependencies = {},
) {
  const logger = dependencies.logger ?? console
  const context = getStripeWebhookContext(event)
  const payment = normalizeStripeCheckoutEvent(event, context)
  const dataStore = dependencies.dataStore ?? createPrismaStripeWebhookDataStore(context, payment)
  const claimed = await dataStore.claimWebhookEvent({
    provider: PaymentProvider.STRIPE,
    eventId: context.eventId,
    type: context.eventType,
    paymentId: context.paymentIntentId ?? "",
    providerCheckoutId: context.checkoutId ?? "",
  })

  if (!claimed) {
    await recoverPaidCheckoutNotifications(payment, context, dataStore, dependencies, logger)
    return { processed: false, reason: "duplicate-event" as const }
  }

  if (!supportedStripeCheckoutEvents.has(event.type)) {
    await dataStore.markWebhookEventProcessed({
      provider: PaymentProvider.STRIPE,
      eventId: event.id,
      processedAt: stripeEventTimestamp(event),
    })
    return { processed: false, reason: "ignored-event" as const }
  }

  if (!payment) {
    const error = new Error("Stripe checkout event did not contain the required fields.")
    await markStripeWebhookFailed(dataStore, event, error)
    throw error
  }

  if (
    !context.checkoutId ||
    !context.checkoutPublicId ||
    !context.checkoutInternalId ||
    !context.confirmationNumber ||
    (payment.outcome === "PAID" && !context.paymentIntentId)
  ) {
    await dataStore.markWebhookEventProcessed({
      provider: PaymentProvider.STRIPE,
      eventId: event.id,
      processedAt: stripeEventTimestamp(event),
    })
    logPaymentEvent(
      "error",
      "Stripe webhook contained invalid checkout references.",
      {
        category: "payment_webhook_unknown_reference",
        provider: "STRIPE",
        providerWebhookEventId: event.id,
        providerCheckoutId: context.checkoutId,
        providerPaymentId: context.paymentIntentId,
      },
      logger,
    )
    return { processed: false, reason: "invalid-reference" as const }
  }

  return processPaymentConfirmation(payment, {
    dataStore,
    confirmationEmailSender: dependencies.confirmationEmailSender,
    logger,
    eventAlreadyClaimed: true,
  })
}

async function recoverPaidCheckoutNotifications(
  payment: ProviderPaymentUpdate | null,
  context: StripeWebhookContext,
  dataStore: PaymentConfirmationDataStore,
  dependencies: ProcessStripeWebhookDependencies,
  logger: StripeWebhookLogger,
) {
  if (
    payment?.outcome !== "PAID" ||
    !context.checkoutId ||
    !context.checkoutPublicId ||
    !context.checkoutInternalId ||
    !context.confirmationNumber ||
    !context.paymentIntentId
  ) {
    return
  }

  const session = await dataStore.getSessionByProviderCheckoutId({
    provider: PaymentProvider.STRIPE,
    providerCheckoutId: context.checkoutId,
  })

  if (session?.status !== "PAID") {
    return
  }

  await dispatchPaymentConfirmationEmails(session, payment, {
    confirmationEmailSender: dependencies.confirmationEmailSender,
    logger,
  })
}

function createPrismaStripeWebhookDataStore(
  context: StripeWebhookContext,
  payment: ProviderPaymentUpdate | null,
): PaymentConfirmationDataStore {
  return {
    async claimWebhookEvent() {
      try {
        await prisma.paymentWebhookEvent.create({
          data: {
            provider: PaymentProvider.STRIPE,
            environment: context.environment,
            eventId: context.eventId,
            type: context.eventType,
            providerCheckoutId: context.checkoutId,
            providerPaymentId: context.paymentIntentId,
          },
        })
        return true
      } catch (error) {
        if (!isUniqueConstraintError(error)) {
          throw error
        }
      }

      const retry = await prisma.paymentWebhookEvent.updateMany({
        where: {
          provider: PaymentProvider.STRIPE,
          eventId: context.eventId,
          OR: [
            { status: "FAILED" },
            {
              status: "PROCESSING",
              updatedAt: { lte: new Date(Date.now() - webhookClaimLeaseMs) },
            },
          ],
        },
        data: {
          status: "PROCESSING",
          environment: context.environment,
          type: context.eventType,
          providerCheckoutId: context.checkoutId,
          providerPaymentId: context.paymentIntentId,
          error: null,
          processedAt: null,
          attempts: { increment: 1 },
        },
      })

      return retry.count === 1
    },
    async markWebhookEventProcessed(input) {
      await prisma.paymentWebhookEvent.update({
        where: {
          provider_eventId: { provider: PaymentProvider.STRIPE, eventId: input.eventId },
        },
        data: {
          status: "PROCESSED",
          checkoutSessionId: input.checkoutSessionId,
          error: null,
          processedAt: input.processedAt,
        },
      })
    },
    async markWebhookEventFailed(input) {
      await prisma.paymentWebhookEvent.update({
        where: {
          provider_eventId: { provider: PaymentProvider.STRIPE, eventId: input.eventId },
        },
        data: {
          status: "FAILED",
          checkoutSessionId: input.checkoutSessionId,
          error: input.error.slice(0, 512),
        },
      })
    },
    async getSessionByProviderCheckoutId() {
      if (
        !payment ||
        !context.checkoutId ||
        !context.checkoutPublicId ||
        !context.checkoutInternalId ||
        !context.confirmationNumber ||
        (payment.outcome === "PAID" && !context.paymentIntentId)
      ) {
        return null
      }

      const session = await prisma.checkoutSession.findFirst({
        where: {
          id: context.checkoutInternalId,
          publicId: context.checkoutPublicId,
          confirmationNumber: context.confirmationNumber,
          paymentProvider: PaymentProvider.STRIPE,
          paymentEnvironment: context.environment,
          providerCheckoutId: context.checkoutId,
        },
        select: {
          id: true,
          status: true,
          carId: true,
          currency: true,
          pickupDate: true,
          pickupTime: true,
          returnDate: true,
          returnTime: true,
          amountDueNowCents: true,
          customerDetails: true,
          confirmationNumber: true,
        },
      })

      if (!session) {
        return null
      }

      const customerDetails = checkoutCustomerDetailsSchema.safeParse(session.customerDetails)

      return {
        ...session,
        customerEmail: customerDetails.success ? customerDetails.data.email : undefined,
      }
    },
    async recordAmountMismatch(input) {
      await recordStripeAmountMismatch(input.sessionId, input.paymentId, input.paymentStatus)
    },
    async recordAmountMismatchAndMarkProcessed(input) {
      await prisma.$transaction([
        prisma.checkoutSession.updateMany({
          where: { id: input.sessionId, status: { not: "PAID" } },
          data: stripeMismatchUpdate(input.paymentStatus),
        }),
        prisma.paymentWebhookEvent.update({
          where: {
            provider_eventId: { provider: PaymentProvider.STRIPE, eventId: input.eventId },
          },
          data: {
            status: "PROCESSED",
            checkoutSessionId: input.sessionId,
            error: null,
            processedAt: input.processedAt,
          },
        }),
      ])
    },
    async findAlreadyPaidMatchingSession(session, paidReservationKey) {
      if (!paidReservationKey) return null

      return prisma.checkoutSession.findFirst({
        where: {
          id: { not: session.id },
          status: "PAID",
          paidReservationKey,
        },
        select: {
          id: true,
          confirmationNumber: true,
        },
      })
    },
    async recordDuplicateCompletedPayment(input) {
      await recordStripeDuplicatePayment(input)
    },
    async recordDuplicateCompletedPaymentAndMarkProcessed(input) {
      await runSerializableTransaction(async (tx) => {
        await tx.checkoutSession.update({
          where: { id: input.sessionId },
          data: stripeDuplicatePaymentUpdate(input.payment, input.alreadyPaidConfirmationNumber),
        })
        await tx.paymentWebhookEvent.update({
          where: {
            provider_eventId: { provider: PaymentProvider.STRIPE, eventId: input.eventId },
          },
          data: {
            status: "PROCESSED",
            checkoutSessionId: input.sessionId,
            error: null,
            processedAt: input.processedAt,
          },
        })
        await finalizeCouponForPaymentOutcome(tx, {
          checkoutSessionId: input.sessionId,
          outcome: "PAID",
          at: input.processedAt,
        })
      })
    },
    async updateSessionForPayment(input) {
      await updateStripeSessionForPayment(input)
      return { outcome: "APPLIED" }
    },
    async updateSessionForPaymentAndMarkProcessed(input) {
      return runSerializableTransaction((tx) =>
        applyStripePaymentTransition(tx, context, input),
      )
    },
  }
}

async function applyStripePaymentTransition(
  tx: Prisma.TransactionClient,
  context: StripeWebhookContext,
  input: {
    session: PaymentConfirmationSession
    payment: ProviderPaymentUpdate
    paidAt: Date
    paidReservationKey?: string
    eventId: string
    processedAt: Date
  },
) {
  const webhookEvent = await tx.paymentWebhookEvent.findUnique({
    where: {
      provider_eventId: { provider: PaymentProvider.STRIPE, eventId: input.eventId },
    },
    select: { status: true },
  })

  if (!webhookEvent || webhookEvent.status !== "PROCESSING") {
    return { outcome: "EVENT_ALREADY_FINALIZED" as const }
  }

  const current = await tx.checkoutSession.findFirst({
    where: {
      id: input.session.id,
      publicId: context.checkoutPublicId as string,
      confirmationNumber: context.confirmationNumber as string,
      paymentProvider: PaymentProvider.STRIPE,
      paymentEnvironment: context.environment,
      providerCheckoutId: context.checkoutId as string,
    },
    select: {
      status: true,
      currency: true,
      amountDueNowCents: true,
      providerPaymentId: true,
    },
  })

  if (!current) {
    throw new Error("Stripe checkout references no longer match the stored checkout.")
  }

  if (
    current.amountDueNowCents !== input.payment.amountCents ||
    current.currency !== input.payment.currency
  ) {
    throw new Error("Stripe payment amount changed during confirmation.")
  }

  if (current.status === "PAID") {
    const differentSuccessfulPayment =
      input.payment.outcome === "PAID" &&
      (!current.providerPaymentId || current.providerPaymentId !== input.payment.paymentId)

    await tx.paymentWebhookEvent.update({
      where: {
        provider_eventId: { provider: PaymentProvider.STRIPE, eventId: input.eventId },
      },
      data: {
        status: "PROCESSED",
        checkoutSessionId: input.session.id,
        error: differentSuccessfulPayment
          ? `DUPLICATE_PAID_PAYMENT:${input.payment.paymentId}`.slice(0, 512)
          : null,
        processedAt: input.processedAt,
      },
    })

    if (differentSuccessfulPayment) {
      return {
        outcome: "DUPLICATE_PAYMENT" as const,
        existingPaymentId: current.providerPaymentId,
      }
    }

    return { outcome: "NO_CHANGE" as const }
  }

  const nextStatus = getNextCheckoutPaymentState(current.status, input.payment.outcome)

  await tx.checkoutSession.update({
    where: { id: input.session.id },
    data: stripePaymentUpdate(
      { status: current.status },
      input.payment,
      nextStatus,
      input.paidAt,
      input.paidReservationKey,
    ),
  })
  await finalizeCouponForPaymentOutcome(tx, {
    checkoutSessionId: input.session.id,
    outcome: input.payment.outcome,
    at: input.paidAt,
  })
  await tx.paymentWebhookEvent.update({
    where: {
      provider_eventId: { provider: PaymentProvider.STRIPE, eventId: input.eventId },
    },
    data: {
      status: "PROCESSED",
      checkoutSessionId: input.session.id,
      error: null,
      processedAt: input.processedAt,
    },
  })

  return { outcome: "APPLIED" as const }
}

async function recordStripeAmountMismatch(sessionId: string, _paymentId: string, paymentStatus: string) {
  await prisma.checkoutSession.updateMany({
    where: { id: sessionId, status: { not: "PAID" } },
    data: stripeMismatchUpdate(paymentStatus),
  })
}

function stripeMismatchUpdate(paymentStatus: string) {
  return {
    paymentProvider: PaymentProvider.STRIPE,
    providerPaymentStatus: `AMOUNT_MISMATCH:${paymentStatus}`.slice(0, 40),
  }
}

async function recordStripeDuplicatePayment(input: {
  sessionId: string
  payment: ProviderPaymentUpdate
  alreadyPaidConfirmationNumber: string
}) {
  await runSerializableTransaction(async (tx) => {
    await tx.checkoutSession.update({
      where: { id: input.sessionId },
      data: stripeDuplicatePaymentUpdate(input.payment, input.alreadyPaidConfirmationNumber),
    })
    await finalizeCouponForPaymentOutcome(tx, {
      checkoutSessionId: input.sessionId,
      outcome: "PAID",
      at: new Date(),
    })
  })
}

function stripeDuplicatePaymentUpdate(payment: ProviderPaymentUpdate, confirmationNumber: string) {
  return {
    paymentProvider: PaymentProvider.STRIPE,
    providerPaymentId: payment.paymentId,
    providerPaymentStatus: `DUPLICATE_PAID:${confirmationNumber}`.slice(0, 40),
  }
}

async function updateStripeSessionForPayment(input: {
  session: PaymentConfirmationSession
  payment: ProviderPaymentUpdate
  nextStatus: PaymentConfirmationSession["status"]
  paidAt: Date
  paidReservationKey?: string
}) {
  await runSerializableTransaction(async (tx) => {
    await tx.checkoutSession.update({
      where: { id: input.session.id },
      data: stripePaymentUpdate(
        input.session,
        input.payment,
        input.nextStatus,
        input.paidAt,
        input.paidReservationKey,
      ),
    })
    await finalizeCouponForPaymentOutcome(tx, {
      checkoutSessionId: input.session.id,
      outcome: input.payment.outcome,
      at: input.paidAt,
    })
  })
}

function stripePaymentUpdate(
  session: Pick<PaymentConfirmationSession, "status">,
  payment: ProviderPaymentUpdate,
  nextStatus: PaymentConfirmationSession["status"],
  paidAt: Date,
  paidReservationKey?: string,
) {
  const wouldRegressPaidState = session.status === "PAID" && payment.outcome !== "PAID"

  return {
    status: nextStatus,
    paymentProvider: PaymentProvider.STRIPE,
    providerPaymentId: wouldRegressPaidState || !payment.paymentId ? undefined : payment.paymentId,
    providerPaymentStatus: wouldRegressPaidState ? undefined : payment.status.slice(0, 40),
    paidReservationKey,
    paidAt: payment.outcome === "PAID" ? paidAt : undefined,
  }
}

function normalizeStripeCheckoutEvent(
  event: Stripe.Event,
  context: StripeWebhookContext,
): ProviderPaymentUpdate | null {
  if (!supportedStripeCheckoutEvents.has(event.type)) {
    return null
  }

  const session = event.data.object as Stripe.Checkout.Session

  if (
    !session ||
    session.object !== "checkout.session" ||
    !context.checkoutId ||
    !Number.isSafeInteger(session.amount_total) ||
    (session.amount_total ?? -1) < 0 ||
    typeof session.currency !== "string"
  ) {
    return null
  }

  const outcome = getStripePaymentOutcome(event.type, session.payment_status)

  return {
    provider: PaymentProvider.STRIPE,
    eventId: event.id,
    eventType: event.type,
    paymentId: context.paymentIntentId ?? "",
    providerCheckoutId: context.checkoutId,
    status: `${event.type}:${session.payment_status}`.slice(0, 40),
    outcome,
    amountCents: session.amount_total as number,
    currency: session.currency.toUpperCase(),
    eventCreatedAt: stripeEventTimestamp(event).toISOString(),
    updatedAt: stripeEventTimestamp(event).toISOString(),
  }
}

function getStripePaymentOutcome(eventType: string, paymentStatus: string): PaymentOutcome {
  if (
    ["checkout.session.completed", "checkout.session.async_payment_succeeded"].includes(eventType) &&
    paymentStatus === "paid"
  ) {
    return "PAID"
  }

  if (eventType === "checkout.session.expired") {
    return "CANCELLED"
  }

  if (eventType === "checkout.session.async_payment_failed") {
    return "FAILED"
  }

  return "PENDING"
}

function getStripeWebhookContext(event: Stripe.Event): StripeWebhookContext {
  const object = event.data.object as Partial<Stripe.Checkout.Session>
  const metadata = object && typeof object === "object" ? object.metadata : null

  return {
    eventId: event.id,
    eventType: event.type,
    environment: event.livemode ? PaymentEnvironment.LIVE : PaymentEnvironment.TEST,
    checkoutId: typeof object?.id === "string" ? object.id : null,
    checkoutPublicId:
      typeof object?.client_reference_id === "string" &&
      object.client_reference_id === metadata?.checkout_public_id
        ? object.client_reference_id
        : null,
    checkoutInternalId: metadata?.checkout_internal_id ?? null,
    confirmationNumber: metadata?.confirmation_number ?? null,
    paymentIntentId: getExpandableId(object?.payment_intent),
  }
}

function getExpandableId(value: string | { id: string } | null | undefined) {
  if (typeof value === "string") return value
  return value && typeof value.id === "string" ? value.id : null
}

function stripeEventTimestamp(event: Stripe.Event) {
  return new Date(event.created * 1_000)
}

async function markStripeWebhookFailed(
  dataStore: PaymentConfirmationDataStore,
  event: Stripe.Event,
  error: Error,
) {
  try {
    await dataStore.markWebhookEventFailed({
      provider: PaymentProvider.STRIPE,
      eventId: event.id,
      error: error.message,
    })
  } catch (markFailedError) {
    logPaymentEvent(
      "error",
      "Unable to mark Stripe webhook event as failed.",
      {
        category: "payment_webhook_processing_failed",
        provider: "STRIPE",
        providerWebhookEventId: event.id,
        error: markFailedError,
      },
    )
  }
}

function isUniqueConstraintError(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002"
}
