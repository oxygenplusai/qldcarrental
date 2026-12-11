import { PaymentEnvironment, PaymentProvider, Prisma } from "@prisma/client"
import { ApiError } from "../api"
import { logPaymentEvent } from "../payment-logging"
import { prisma } from "../prisma"
import { getStripeClient, getStripeEnvironment, getStripeSiteUrl } from "../stripe"
import { checkoutCustomerDetailsSchema } from "../validation/checkout-session"
import { authorizedPaymentCheckoutRequestSchema } from "../validation/payment-checkout"
import {
  assertCheckoutPricingConsistency,
  expireCheckoutPaymentSession,
  mapProviderEnvironment,
  type TrustedCheckoutPricingSnapshot,
} from "./payment-state"

interface CheckoutSessionForStripe extends TrustedCheckoutPricingSnapshot {
  id: string
  publicId: string
  accessToken: string | null
  confirmationNumber: string
  status: "PENDING" | "PAYMENT_STARTED" | "PAID" | "EXPIRED" | "CANCELLED"
  expiresAt: Date
  paymentProvider: PaymentProvider | null
  paymentEnvironment: PaymentEnvironment | null
  paymentIdempotencyKey: string | null
  providerCheckoutId: string | null
  providerCheckoutUrl: string | null
  couponRedemption: {
    status: "RESERVED" | "REDEEMED" | "RELEASED"
  } | null
  customerDetails: Prisma.JsonValue
  car: {
    name: string
    slug: string
    isListed: boolean
  }
}

interface StripeCheckoutDataStore {
  getSession(publicId: string, accessToken: string): Promise<CheckoutSessionForStripe | null>
  markExpired(id: string, now: Date): Promise<void>
  markPaymentStarted(input: {
    id: string
    environment: "test" | "live"
    idempotencyKey: string
    checkoutId: string
    checkoutUrl: string
    expiresAt: Date
    startedAt: Date
  }): Promise<void>
}

export interface StripeHostedCheckoutRequest {
  idempotencyKey: string
  amountCents: number
  currency: "AUD"
  customerEmail: string
  successUrl: string
  cancelUrl: string
  checkoutPublicId: string
  checkoutInternalId: string
  confirmationNumber: string
  carName: string
  paymentOption: "FULL" | "DEPOSIT_15" | "DEPOSIT_25"
  expiresAt: Date
}

export interface StripeHostedCheckoutResult {
  environment: "test" | "live"
  checkoutId: string
  checkoutUrl: string
  expiresAt: Date
}

interface CreateStripeCheckoutDependencies {
  dataStore?: StripeCheckoutDataStore
  checkoutCreator?: (input: StripeHostedCheckoutRequest) => Promise<StripeHostedCheckoutResult>
  logger?: StripeCheckoutLogger
  now?: Date
  siteUrl?: string
}

type StripeCheckoutLogger = Pick<Console, "error"> & Partial<Pick<Console, "info">>

export interface StripeCheckoutResult {
  checkoutUrl: string
  checkoutSession: {
    id: string
    confirmationNumber: string
    status: "PAYMENT_STARTED"
    expiresAt: string
  }
  payment: {
    provider: "STRIPE"
    environment: "test" | "live"
  }
}

const prismaStripeCheckoutDataStore: StripeCheckoutDataStore = {
  async getSession(publicId, accessToken) {
    return prisma.checkoutSession.findFirst({
      where: {
        publicId,
        accessToken,
      },
      select: {
        id: true,
        publicId: true,
        accessToken: true,
        confirmationNumber: true,
        status: true,
        currency: true,
        rentalDays: true,
        dailyRateCents: true,
        baseRentalSubtotalCents: true,
        discountedBaseRentalSubtotalCents: true,
        couponId: true,
        couponDiscountCents: true,
        extrasTotalCents: true,
        coverageTotalCents: true,
        subtotalExGstCents: true,
        gstRatePercent: true,
        gstCents: true,
        totalIncGstCents: true,
        grandTotalCents: true,
        amountDueNowCents: true,
        remainingBalanceCents: true,
        paymentOption: true,
        expiresAt: true,
        paymentProvider: true,
        paymentEnvironment: true,
        paymentIdempotencyKey: true,
        providerCheckoutId: true,
        providerCheckoutUrl: true,
        couponRedemption: {
          select: {
            status: true,
          },
        },
        customerDetails: true,
        car: {
          select: {
            name: true,
            slug: true,
            isListed: true,
          },
        },
      },
    })
  },
  async markExpired(id, now) {
    await expireCheckoutPaymentSession(id, now)
  },
  async markPaymentStarted(input) {
    await prisma.$transaction(async (tx) => {
      const result = await tx.checkoutSession.updateMany({
        where: {
          id: input.id,
          expiresAt: { gt: input.startedAt },
          OR: [
            { status: "PENDING" },
            {
              status: "PAYMENT_STARTED",
              paymentProvider: "STRIPE",
              paymentIdempotencyKey: input.idempotencyKey,
            },
          ],
        },
        data: {
          status: "PAYMENT_STARTED",
          paymentProvider: "STRIPE",
          paymentEnvironment: mapProviderEnvironment(PaymentProvider.STRIPE, input.environment),
          paymentIdempotencyKey: input.idempotencyKey,
          providerCheckoutId: input.checkoutId,
          providerCheckoutUrl: input.checkoutUrl,
          providerPaymentStatus: "open",
          paymentStartedAt: input.startedAt,
          expiresAt: input.expiresAt,
        },
      })

      if (result.count !== 1) {
        throw new ApiError("Checkout session is no longer available.", 409)
      }

      await tx.couponRedemption.updateMany({
        where: {
          checkoutSessionId: input.id,
          status: "RESERVED",
        },
        data: { expiresAt: input.expiresAt },
      })
    })
  },
}

export async function createStripeCheckout(
  rawInput: unknown,
  dependencies: CreateStripeCheckoutDependencies = {},
): Promise<StripeCheckoutResult> {
  const input = authorizedPaymentCheckoutRequestSchema.parse(rawInput)
  const dataStore = dependencies.dataStore ?? prismaStripeCheckoutDataStore
  const logger = dependencies.logger ?? console
  const now = dependencies.now ?? new Date()
  const session = await dataStore.getSession(input.checkoutSessionId, input.accessToken)

  if (!session) {
    throw new ApiError("Checkout session was not found.", 404)
  }

  if (["PAID", "CANCELLED"].includes(session.status)) {
    throw new ApiError("Checkout session is no longer available.", 409)
  }

  if (session.status === "EXPIRED") {
    throw new ApiError("Checkout session has expired.", 410)
  }

  if (session.expiresAt.getTime() <= now.getTime()) {
    await dataStore.markExpired(session.id, now)
    throw new ApiError("Checkout session has expired.", 410)
  }

  if (!session.car.isListed) {
    throw new ApiError("This vehicle is no longer available.", 404)
  }

  if (session.couponId && session.couponRedemption?.status !== "RESERVED") {
    throw new ApiError("The coupon reservation is no longer available. Prepare checkout again.", 409)
  }

  assertCheckoutPricingConsistency(session)

  if (session.status === "PAYMENT_STARTED") {
    if (
      session.paymentProvider === PaymentProvider.STRIPE &&
      session.providerCheckoutId &&
      session.providerCheckoutUrl
    ) {
      logPaymentEvent(
        "info",
        "Reusing existing Stripe Checkout Session.",
        {
          category: "payment_checkout_reused",
          provider: "STRIPE",
          checkoutSessionId: session.id,
          checkoutPublicId: session.publicId,
          confirmationNumber: session.confirmationNumber,
          providerCheckoutId: session.providerCheckoutId,
        },
        logger,
      )

      return mapStripeCheckoutResult(session, {
        environment: session.paymentEnvironment === PaymentEnvironment.LIVE ? "live" : "test",
        checkoutId: session.providerCheckoutId,
        checkoutUrl: session.providerCheckoutUrl,
        expiresAt: session.expiresAt,
      })
    }

    throw new ApiError("Checkout session is already being processed by another payment provider.", 409)
  }

  if (session.status !== "PENDING" || (session.paymentProvider && session.paymentProvider !== PaymentProvider.STRIPE)) {
    throw new ApiError("Checkout session is no longer available.", 409)
  }

  const customerDetails = checkoutCustomerDetailsSchema.safeParse(session.customerDetails)

  if (!customerDetails.success || !session.accessToken) {
    throw new ApiError("Checkout session customer details are invalid.", 409)
  }

  const idempotencyKey = session.paymentIdempotencyKey ?? `qch-stripe-${session.publicId}`
  const siteUrl = dependencies.siteUrl ?? getStripeSiteUrl()
  const urls = buildStripeCheckoutUrls(session, siteUrl)
  let hostedCheckout: StripeHostedCheckoutResult

  try {
    hostedCheckout = await (dependencies.checkoutCreator ?? createStripeHostedCheckoutSession)({
      idempotencyKey,
      amountCents: session.amountDueNowCents,
      currency: "AUD",
      customerEmail: customerDetails.data.email,
      successUrl: urls.successUrl,
      cancelUrl: urls.cancelUrl,
      checkoutPublicId: session.publicId,
      checkoutInternalId: session.id,
      confirmationNumber: session.confirmationNumber,
      carName: session.car.name,
      paymentOption: session.paymentOption,
      expiresAt: new Date(now.getTime() + 31 * 60 * 1_000),
    })
  } catch (error) {
    logPaymentEvent(
      "error",
      "Stripe Checkout Session creation failed.",
      {
        category: "payment_checkout_creation_failed",
        provider: "STRIPE",
        checkoutSessionId: session.id,
        checkoutPublicId: session.publicId,
        confirmationNumber: session.confirmationNumber,
        expectedAmountCents: session.amountDueNowCents,
        expectedCurrency: session.currency,
        error,
      },
      logger,
    )
    throw new ApiError("Unable to create secure checkout.", 502)
  }

  try {
    await dataStore.markPaymentStarted({
      id: session.id,
      environment: hostedCheckout.environment,
      idempotencyKey,
      checkoutId: hostedCheckout.checkoutId,
      checkoutUrl: hostedCheckout.checkoutUrl,
      expiresAt: hostedCheckout.expiresAt,
      startedAt: now,
    })
  } catch (error) {
    logPaymentEvent(
      "error",
      "Unable to persist Stripe Checkout Session identifiers.",
      {
        category: "payment_checkout_creation_failed",
        provider: "STRIPE",
        checkoutSessionId: session.id,
        checkoutPublicId: session.publicId,
        confirmationNumber: session.confirmationNumber,
        providerCheckoutId: hostedCheckout.checkoutId,
        error,
      },
      logger,
    )
    throw new ApiError("Unable to save secure checkout.", 500)
  }

  logPaymentEvent(
    "info",
    "Created Stripe Checkout Session.",
    {
      category: "payment_checkout_created",
      provider: "STRIPE",
      checkoutSessionId: session.id,
      checkoutPublicId: session.publicId,
      confirmationNumber: session.confirmationNumber,
      providerCheckoutId: hostedCheckout.checkoutId,
      expectedAmountCents: session.amountDueNowCents,
      expectedCurrency: session.currency,
    },
    logger,
  )

  return mapStripeCheckoutResult(session, hostedCheckout)
}

async function createStripeHostedCheckoutSession(
  input: StripeHostedCheckoutRequest,
): Promise<StripeHostedCheckoutResult> {
  const stripe = getStripeClient()
  const environment = getStripeEnvironment()
  const metadata = {
    checkout_public_id: input.checkoutPublicId,
    checkout_internal_id: input.checkoutInternalId,
    confirmation_number: input.confirmationNumber,
    payment_option: input.paymentOption,
  }
  const checkout = await stripe.checkout.sessions.create(
    {
      ui_mode: "hosted_page",
      mode: "payment",
      billing_address_collection: "auto",
      phone_number_collection: { enabled: false },
      automatic_tax: { enabled: false },
      allow_promotion_codes: false,
      allowed_payment_method_types: ["card"],
      submit_type: "auto",
      integration_identifier: "hosted_web_0001",
      origin_context: "web",
      expires_at: Math.floor(input.expiresAt.getTime() / 1_000),
      success_url: input.successUrl,
      cancel_url: input.cancelUrl,
      customer_email: input.customerEmail,
      client_reference_id: input.checkoutPublicId,
      metadata,
      payment_intent_data: { metadata },
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: input.currency.toLowerCase(),
            unit_amount: input.amountCents,
            product_data: {
              name: `Queensland Car Rental - ${input.carName}`.slice(0, 250),
              description: `${input.confirmationNumber} - ${getPaymentDescription(input.paymentOption)} - GST included`.slice(
                0,
                500,
              ),
            },
          },
        },
      ],
    },
    {
      idempotencyKey: input.idempotencyKey,
    },
  )

  if (!checkout.url) {
    throw new Error("Stripe did not return a hosted Checkout URL.")
  }

  return {
    environment,
    checkoutId: checkout.id,
    checkoutUrl: checkout.url,
    expiresAt: new Date(checkout.expires_at * 1_000),
  }
}

function buildStripeCheckoutUrls(session: CheckoutSessionForStripe, siteUrl: string) {
  const successUrl = new URL("/checkout/confirmation", siteUrl)
  successUrl.searchParams.set("sessionId", session.publicId)

  const cancelUrl = new URL(`/reserve/${encodeURIComponent(session.car.slug)}`, siteUrl)
  cancelUrl.searchParams.set("payment", "cancelled")

  return {
    successUrl: successUrl.toString(),
    cancelUrl: cancelUrl.toString(),
  }
}

function getPaymentDescription(paymentOption: CheckoutSessionForStripe["paymentOption"]) {
  if (paymentOption === "DEPOSIT_25") {
    return "25% booking deposit"
  }

  if (paymentOption === "DEPOSIT_15") {
    return "15% booking deposit"
  }

  return "Full booking payment"
}

function mapStripeCheckoutResult(
  session: CheckoutSessionForStripe,
  hostedCheckout: StripeHostedCheckoutResult,
): StripeCheckoutResult {
  return {
    checkoutUrl: hostedCheckout.checkoutUrl,
    checkoutSession: {
      id: session.publicId,
      confirmationNumber: session.confirmationNumber,
      status: "PAYMENT_STARTED",
      expiresAt: hostedCheckout.expiresAt.toISOString(),
    },
    payment: {
      provider: "STRIPE",
      environment: hostedCheckout.environment,
    },
  }
}
