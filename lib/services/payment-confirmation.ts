import { PaymentProvider } from "@prisma/client"
import { logPaymentEvent } from "../payment-logging"
import {
  sendCheckoutNotificationEmailsForSession,
  type CheckoutNotificationEmailsResult,
} from "./checkout-confirmation-email"
import {
  buildPaidReservationKey,
  getNextCheckoutPaymentState,
  paymentAmountMatches,
  shouldDispatchConfirmationEmail,
  type CheckoutPaymentState,
  type PaymentOutcome,
} from "./payment-state"

export interface ProviderPaymentUpdate {
  provider: PaymentProvider
  eventId: string
  eventType: string
  paymentId: string
  providerCheckoutId: string
  status: string
  outcome: PaymentOutcome
  amountCents: number
  currency: string
  eventCreatedAt: string | null
  updatedAt: string | null
}

export interface PaymentConfirmationSession {
  id: string
  status: CheckoutPaymentState
  carId?: string
  currency: string
  pickupDate?: string
  pickupTime?: string
  returnDate?: string
  returnTime?: string
  amountDueNowCents: number
  customerEmail?: string
  confirmationNumber?: string
}

interface AlreadyPaidSession {
  id: string
  confirmationNumber: string
}

export type PaymentTransitionResult =
  | { outcome: "APPLIED" }
  | { outcome: "NO_CHANGE" }
  | { outcome: "EVENT_ALREADY_FINALIZED" }
  | { outcome: "DUPLICATE_PAYMENT"; existingPaymentId: string | null }

export interface PaymentConfirmationDataStore {
  claimWebhookEvent(input: {
    provider: PaymentProvider
    eventId: string
    type: string
    paymentId: string
    providerCheckoutId: string
  }): Promise<boolean>
  markWebhookEventProcessed(input: {
    provider: PaymentProvider
    eventId: string
    checkoutSessionId?: string
    processedAt: Date
  }): Promise<void>
  markWebhookEventFailed(input: {
    provider: PaymentProvider
    eventId: string
    checkoutSessionId?: string
    error: string
  }): Promise<void>
  getSessionByProviderCheckoutId(input: {
    provider: PaymentProvider
    providerCheckoutId: string
  }): Promise<PaymentConfirmationSession | null>
  recordAmountMismatch(input: {
    provider: PaymentProvider
    sessionId: string
    paymentId: string
    paymentStatus: string
  }): Promise<void>
  recordAmountMismatchAndMarkProcessed?(input: {
    provider: PaymentProvider
    sessionId: string
    paymentId: string
    paymentStatus: string
    eventId: string
    processedAt: Date
  }): Promise<void>
  findAlreadyPaidMatchingSession?(
    session: PaymentConfirmationSession,
    paidReservationKey?: string,
  ): Promise<AlreadyPaidSession | null>
  recordDuplicateCompletedPayment?(input: {
    provider: PaymentProvider
    sessionId: string
    payment: ProviderPaymentUpdate
    alreadyPaidSessionId: string
    alreadyPaidConfirmationNumber: string
  }): Promise<void>
  recordDuplicateCompletedPaymentAndMarkProcessed?(input: {
    provider: PaymentProvider
    sessionId: string
    payment: ProviderPaymentUpdate
    alreadyPaidSessionId: string
    alreadyPaidConfirmationNumber: string
    eventId: string
    processedAt: Date
  }): Promise<void>
  updateSessionForPayment(input: {
    provider: PaymentProvider
    session: PaymentConfirmationSession
    payment: ProviderPaymentUpdate
    nextStatus: CheckoutPaymentState
    paidAt: Date
    paidReservationKey?: string
  }): Promise<PaymentTransitionResult | void>
  updateSessionForPaymentAndMarkProcessed?(input: {
    provider: PaymentProvider
    session: PaymentConfirmationSession
    payment: ProviderPaymentUpdate
    nextStatus: CheckoutPaymentState
    paidAt: Date
    paidReservationKey?: string
    eventId: string
    processedAt: Date
  }): Promise<PaymentTransitionResult | void>
}

interface ProcessPaymentConfirmationDependencies {
  dataStore: PaymentConfirmationDataStore
  confirmationEmailSender?: (sessionId: string) => Promise<unknown>
  logger?: PaymentConfirmationLogger
  eventAlreadyClaimed?: boolean
}

type PaymentConfirmationLogger = Pick<Console, "error"> & Partial<Pick<Console, "info">>

export async function processPaymentConfirmation(
  payment: ProviderPaymentUpdate,
  dependencies: ProcessPaymentConfirmationDependencies,
) {
  const { dataStore } = dependencies
  const logger = dependencies.logger ?? console
  const claimed = dependencies.eventAlreadyClaimed
    ? true
    : await dataStore.claimWebhookEvent({
        provider: payment.provider,
        eventId: payment.eventId,
        type: payment.eventType,
        paymentId: payment.paymentId,
        providerCheckoutId: payment.providerCheckoutId,
      })

  if (!claimed) {
    return { processed: false, reason: "duplicate-event" as const }
  }

  let checkoutSessionId: string | undefined

  try {
    const session = await dataStore.getSessionByProviderCheckoutId({
      provider: payment.provider,
      providerCheckoutId: payment.providerCheckoutId,
    })

    if (!session) {
      await dataStore.markWebhookEventProcessed({
        provider: payment.provider,
        eventId: payment.eventId,
        processedAt: getPaymentTimestamp(payment.eventCreatedAt),
      })
      logPaymentEvent(
        "error",
        "Payment webhook referenced an unknown checkout.",
        paymentLogDetails(payment, { category: "payment_webhook_unknown_reference" }),
        logger,
      )

      return { processed: false, reason: "unknown-order" as const }
    }

    checkoutSessionId = session.id

    if (!paymentAmountMatches(session, payment)) {
      await recordAmountMismatch({
        dataStore,
        payment,
        processedAt: getPaymentTimestamp(payment.eventCreatedAt),
        sessionId: session.id,
      })
      logPaymentEvent(
        "error",
        "Payment webhook amount did not match checkout session.",
        paymentLogDetails(payment, {
          category: "payment_webhook_amount_mismatch",
          checkoutSessionId: session.id,
          confirmationNumber: session.confirmationNumber,
          expectedAmountCents: session.amountDueNowCents,
          expectedCurrency: session.currency,
        }),
        logger,
      )

      return { processed: false, reason: "amount-mismatch" as const }
    }

    const paidReservationKey =
      payment.outcome === "PAID"
        ? buildPaidReservationKey({
            ...session,
            customerEmail: session.customerEmail,
          })
        : undefined

    if (payment.outcome === "PAID") {
      const alreadyPaidSession = await dataStore.findAlreadyPaidMatchingSession?.(session, paidReservationKey)

      if (alreadyPaidSession) {
        await recordDuplicateCompletedPayment({
          dataStore,
          payment,
          processedAt: getPaymentTimestamp(payment.eventCreatedAt),
          sessionId: session.id,
          alreadyPaidSession,
        })
        logDuplicatePayment(logger, payment, session, alreadyPaidSession, false)

        return { processed: false, reason: "duplicate-completed-payment" as const }
      }
    }

    try {
      const transition = await updateSessionForPayment({
        dataStore,
        payment,
        processedAt: getPaymentTimestamp(payment.eventCreatedAt),
        session,
        nextStatus: getNextCheckoutPaymentState(session.status, payment.outcome),
        paidAt: getPaymentTimestamp(payment.updatedAt),
        paidReservationKey,
      })

      if (transition.outcome === "DUPLICATE_PAYMENT") {
        logPaymentEvent(
          "error",
          "Different successful payment detected for an already-paid checkout.",
          paymentLogDetails(payment, {
            category: "payment_webhook_duplicate_payment",
            checkoutSessionId: session.id,
            confirmationNumber: session.confirmationNumber,
            reason: transition.existingPaymentId
              ? `checkout already paid by ${transition.existingPaymentId}`
              : "checkout already paid by another payment",
          }),
          logger,
        )

        return { processed: false, reason: "duplicate-completed-payment" as const }
      }

      if (transition.outcome === "EVENT_ALREADY_FINALIZED") {
        return { processed: false, reason: "duplicate-event" as const }
      }

      if (transition.outcome === "NO_CHANGE") {
        if (shouldDispatchConfirmationEmail(payment.outcome)) {
          await dispatchPaymentConfirmationEmails(session, payment, {
            confirmationEmailSender: dependencies.confirmationEmailSender,
            logger,
          })
        }

        logPaymentEvent(
          "info",
          "Payment webhook required no state change.",
          paymentLogDetails(payment, {
            category: "payment_webhook_processed",
            checkoutSessionId: session.id,
            confirmationNumber: session.confirmationNumber,
          }),
          logger,
        )

        return { processed: true, status: payment.status }
      }
    } catch (error) {
      if (!paidReservationKey || !isUniqueConstraintError(error)) {
        throw error
      }

      const alreadyPaidSession = await dataStore.findAlreadyPaidMatchingSession?.(session, paidReservationKey)

      if (!alreadyPaidSession) {
        throw error
      }

      await recordDuplicateCompletedPayment({
        dataStore,
        payment,
        processedAt: getPaymentTimestamp(payment.eventCreatedAt),
        sessionId: session.id,
        alreadyPaidSession,
      })
      logDuplicatePayment(logger, payment, session, alreadyPaidSession, true)

      return { processed: false, reason: "duplicate-completed-payment" as const }
    }

    if (shouldDispatchConfirmationEmail(payment.outcome)) {
      await dispatchPaymentConfirmationEmails(session, payment, {
        confirmationEmailSender: dependencies.confirmationEmailSender,
        logger,
      })
    }

    logPaymentEvent(
      "info",
      "Processed payment webhook.",
      paymentLogDetails(payment, {
        category: "payment_webhook_processed",
        checkoutSessionId: session.id,
        confirmationNumber: session.confirmationNumber,
      }),
      logger,
    )

    return { processed: true, status: payment.status }
  } catch (error) {
    logPaymentEvent(
      "error",
      "Failed to process payment webhook.",
      paymentLogDetails(payment, {
        category: "payment_webhook_processing_failed",
        checkoutSessionId,
        error,
      }),
      logger,
    )

    try {
      await dataStore.markWebhookEventFailed({
        provider: payment.provider,
        eventId: payment.eventId,
        checkoutSessionId,
        error: error instanceof Error ? error.message : "Unable to process payment webhook.",
      })
    } catch (markFailedError) {
      logger.error("Unable to mark payment webhook event as failed.", markFailedError)
    }

    throw error
  }
}

export async function dispatchPaymentConfirmationEmails(
  session: PaymentConfirmationSession,
  payment: ProviderPaymentUpdate,
  dependencies: {
    confirmationEmailSender?: (sessionId: string) => Promise<unknown>
    logger?: PaymentConfirmationLogger
  } = {},
) {
  const logger = dependencies.logger ?? console

  try {
    const result = await (dependencies.confirmationEmailSender ?? sendCheckoutNotificationEmailsForSession)(session.id)

    if (isNotificationDeliveryFailure(result)) {
      throw new Error("One or more booking confirmation emails could not be delivered.")
    }
  } catch (error) {
    logPaymentEvent(
      "error",
      "Unable to send checkout confirmation email.",
      paymentLogDetails(payment, {
        category: "payment_confirmation_email_failed",
        checkoutSessionId: session.id,
        confirmationNumber: session.confirmationNumber,
        error,
      }),
      logger,
    )
    throw error
  }
}

function isNotificationDeliveryFailure(result: unknown): result is CheckoutNotificationEmailsResult {
  if (!result || typeof result !== "object" || !("customer" in result) || !("owner" in result)) {
    return false
  }

  const notifications = result as CheckoutNotificationEmailsResult
  return [notifications.customer, notifications.owner].some(
    (notification) => !notification.sent && notification.skippedReason !== "already-sent",
  )
}

function paymentLogDetails(
  payment: ProviderPaymentUpdate,
  details: {
    category:
      | "payment_webhook_unknown_reference"
      | "payment_webhook_amount_mismatch"
      | "payment_webhook_duplicate_payment"
      | "payment_webhook_processed"
      | "payment_webhook_processing_failed"
      | "payment_confirmation_email_failed"
    checkoutSessionId?: string
    confirmationNumber?: string
    expectedAmountCents?: number
    expectedCurrency?: string
    reason?: string
    error?: unknown
  },
) {
  return {
    ...details,
    provider: payment.provider,
    providerWebhookEventId: payment.eventId,
    providerPaymentId: payment.paymentId,
    providerCheckoutId: payment.providerCheckoutId,
    receivedAmountCents: payment.amountCents,
    receivedCurrency: payment.currency,
    status: payment.status,
  }
}

function logDuplicatePayment(
  logger: PaymentConfirmationLogger,
  payment: ProviderPaymentUpdate,
  session: PaymentConfirmationSession,
  alreadyPaidSession: AlreadyPaidSession,
  concurrent: boolean,
) {
  logPaymentEvent(
    "error",
    concurrent ? "Concurrent duplicate payment detected." : "Duplicate payment detected.",
    paymentLogDetails(payment, {
      category: "payment_webhook_duplicate_payment",
      checkoutSessionId: session.id,
      confirmationNumber: session.confirmationNumber,
      reason: `already paid by ${alreadyPaidSession.confirmationNumber}`,
    }),
    logger,
  )
}

async function recordAmountMismatch(input: {
  dataStore: PaymentConfirmationDataStore
  payment: ProviderPaymentUpdate
  processedAt: Date
  sessionId: string
}) {
  const data = {
    provider: input.payment.provider,
    eventId: input.payment.eventId,
    processedAt: input.processedAt,
    sessionId: input.sessionId,
    paymentId: input.payment.paymentId,
    paymentStatus: input.payment.status,
  }

  if (input.dataStore.recordAmountMismatchAndMarkProcessed) {
    await input.dataStore.recordAmountMismatchAndMarkProcessed(data)
    return
  }

  await input.dataStore.recordAmountMismatch(data)
  await input.dataStore.markWebhookEventProcessed({
    provider: input.payment.provider,
    eventId: input.payment.eventId,
    checkoutSessionId: input.sessionId,
    processedAt: input.processedAt,
  })
}

async function recordDuplicateCompletedPayment(input: {
  dataStore: PaymentConfirmationDataStore
  payment: ProviderPaymentUpdate
  processedAt: Date
  sessionId: string
  alreadyPaidSession: AlreadyPaidSession
}) {
  const data = {
    provider: input.payment.provider,
    eventId: input.payment.eventId,
    processedAt: input.processedAt,
    sessionId: input.sessionId,
    payment: input.payment,
    alreadyPaidSessionId: input.alreadyPaidSession.id,
    alreadyPaidConfirmationNumber: input.alreadyPaidSession.confirmationNumber,
  }

  if (input.dataStore.recordDuplicateCompletedPaymentAndMarkProcessed) {
    await input.dataStore.recordDuplicateCompletedPaymentAndMarkProcessed(data)
    return
  }

  await input.dataStore.recordDuplicateCompletedPayment?.(data)
  await input.dataStore.markWebhookEventProcessed({
    provider: input.payment.provider,
    eventId: input.payment.eventId,
    checkoutSessionId: input.sessionId,
    processedAt: input.processedAt,
  })
}

async function updateSessionForPayment(input: {
  dataStore: PaymentConfirmationDataStore
  payment: ProviderPaymentUpdate
  processedAt: Date
  session: PaymentConfirmationSession
  nextStatus: CheckoutPaymentState
  paidAt: Date
  paidReservationKey?: string
}): Promise<PaymentTransitionResult> {
  const data = {
    provider: input.payment.provider,
    eventId: input.payment.eventId,
    processedAt: input.processedAt,
    session: input.session,
    payment: input.payment,
    nextStatus: input.nextStatus,
    paidAt: input.paidAt,
    paidReservationKey: input.paidReservationKey,
  }

  if (input.dataStore.updateSessionForPaymentAndMarkProcessed) {
    return (await input.dataStore.updateSessionForPaymentAndMarkProcessed(data)) ?? { outcome: "APPLIED" }
  }

  const result = (await input.dataStore.updateSessionForPayment(data)) ?? { outcome: "APPLIED" as const }
  await input.dataStore.markWebhookEventProcessed({
    provider: input.payment.provider,
    eventId: input.payment.eventId,
    checkoutSessionId: input.session.id,
    processedAt: input.processedAt,
  })
  return result
}

function getPaymentTimestamp(value: string | null) {
  if (!value) {
    return new Date()
  }

  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? new Date() : date
}

function isUniqueConstraintError(error: unknown) {
  return Boolean(
    error &&
      typeof error === "object" &&
      "code" in error &&
      (error as { code?: unknown }).code === "P2002",
  )
}
