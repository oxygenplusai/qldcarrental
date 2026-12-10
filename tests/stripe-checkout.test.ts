import assert from "node:assert/strict"
import { PaymentEnvironment, PaymentProvider } from "@prisma/client"
import { describe, it } from "node:test"
import { ApiError } from "../lib/api"
import {
  createStripeCheckout,
  type StripeHostedCheckoutRequest,
  type StripeHostedCheckoutResult,
} from "../lib/services/stripe-checkout"

const now = new Date("2026-11-15T00:00:00.000Z")
const request = {
  checkoutSessionId: "cs_stripe_checkout",
  accessToken: "at_stripe_checkout",
}

function createSession(overrides: Record<string, unknown> = {}) {
  return {
    id: "checkout_internal_1",
    publicId: request.checkoutSessionId,
    accessToken: request.accessToken,
    confirmationNumber: "QCH-20261115-ABC123",
    status: "PENDING" as const,
    currency: "AUD",
    rentalDays: 2,
    dailyRateCents: 5_000,
    baseRentalSubtotalCents: 10_000,
    discountedBaseRentalSubtotalCents: 10_000,
    couponId: null,
    couponDiscountCents: 0,
    extrasTotalCents: 1_000,
    coverageTotalCents: 0,
    subtotalExGstCents: 11_000,
    gstRatePercent: 10,
    gstCents: 1_100,
    totalIncGstCents: 12_100,
    grandTotalCents: 12_100,
    amountDueNowCents: 12_100,
    remainingBalanceCents: 0,
    paymentOption: "FULL" as const,
    expiresAt: new Date("2026-11-15T00:30:00.000Z"),
    paymentProvider: null,
    paymentEnvironment: null,
    paymentIdempotencyKey: null,
    providerCheckoutId: null,
    providerCheckoutUrl: null,
    couponRedemption: null,
    customerDetails: {
      fullName: "Jane Driver",
      email: "jane@example.com",
      phone: "+61400111222",
      countryOfOrigin: "AU",
      city: "Gold Coast",
      addressLine: "1 Test Street",
      comments: "",
    },
    car: {
      name: "Toyota Kluger",
      slug: "toyota-kluger",
      isListed: true,
    },
    ...overrides,
  }
}

function createFixture(initialSession = createSession()) {
  const session = initialSession
  let expired = false
  let marks = 0

  return {
    session,
    dataStore: {
      async getSession(publicId: string, accessToken: string) {
        return publicId === session.publicId && accessToken === session.accessToken ? session : null
      },
      async markExpired() {
        expired = true
        Object.assign(session, { status: "EXPIRED" as const })
      },
      async markPaymentStarted(input: {
        environment: "test" | "live"
        idempotencyKey: string
        checkoutId: string
        checkoutUrl: string
        expiresAt: Date
      }) {
        marks += 1
        Object.assign(session, {
          status: "PAYMENT_STARTED" as const,
          paymentProvider: PaymentProvider.STRIPE,
          paymentEnvironment:
            input.environment === "live" ? PaymentEnvironment.LIVE : PaymentEnvironment.TEST,
          paymentIdempotencyKey: input.idempotencyKey,
          providerCheckoutId: input.checkoutId,
          providerCheckoutUrl: input.checkoutUrl,
          expiresAt: input.expiresAt,
        })
      },
    },
    state: () => ({ expired, marks }),
  }
}

const hostedCheckout: StripeHostedCheckoutResult = {
  environment: "test",
  checkoutId: "cs_test_hosted_1",
  checkoutUrl: "https://checkout.stripe.test/c/pay/cs_test_hosted_1",
  expiresAt: new Date("2026-11-15T00:31:00.000Z"),
}

describe("Stripe hosted checkout creation", () => {
  it("uses only the authoritative AUD amount and ignores browser totals", async () => {
    const fixture = createFixture()
    let sent: StripeHostedCheckoutRequest | undefined

    const result = await createStripeCheckout(
      { ...request, amountDueNowCents: 1, currency: "USD", gstCents: 0, totalIncGstCents: 1 },
      {
        dataStore: fixture.dataStore,
        now,
        siteUrl: "https://qldcarhire.com.au",
        async checkoutCreator(input) {
          sent = input
          return hostedCheckout
        },
        logger: { error() {}, info() {} },
      },
    )

    assert.equal(sent?.amountCents, 12_100)
    assert.equal(sent?.currency, "AUD")
    assert.equal(sent?.idempotencyKey, `qch-stripe-${request.checkoutSessionId}`)
    assert.equal(sent?.customerEmail, "jane@example.com")
    assert.match(sent?.successUrl ?? "", /checkout\/confirmation/)
    assert.doesNotMatch(sent?.successUrl ?? "", /accessToken=/)
    assert.match(sent?.cancelUrl ?? "", /reserve\/toyota-kluger/)
    assert.equal(sent?.expiresAt.toISOString(), "2026-11-15T00:31:00.000Z")
    assert.equal(result.checkoutUrl, hostedCheckout.checkoutUrl)
    assert.equal(result.checkoutSession.expiresAt, "2026-11-15T00:31:00.000Z")
    assert.equal(fixture.state().marks, 1)
  })

  it("sends the trusted GST-inclusive deposit after the stored coupon discount", async () => {
    const fixture = createFixture(
      createSession({
        baseRentalSubtotalCents: 10_000,
        couponId: "coupon_regular",
        couponDiscountCents: 2_000,
        discountedBaseRentalSubtotalCents: 8_000,
        extrasTotalCents: 1_000,
        subtotalExGstCents: 9_000,
        gstCents: 900,
        totalIncGstCents: 9_900,
        grandTotalCents: 9_900,
        amountDueNowCents: 2_475,
        remainingBalanceCents: 7_425,
        paymentOption: "DEPOSIT_25",
        couponRedemption: { status: "RESERVED" },
      }),
    )
    let sent: StripeHostedCheckoutRequest | undefined

    await createStripeCheckout(request, {
      dataStore: fixture.dataStore,
      now,
      siteUrl: "https://qldcarhire.com.au",
      async checkoutCreator(input) {
        sent = input
        return hostedCheckout
      },
      logger: { error() {}, info() {} },
    })

    assert.equal(sent?.amountCents, 2_475)
    assert.equal(sent?.currency, "AUD")
    assert.equal(sent?.paymentOption, "DEPOSIT_25")
  })

  it("rejects expired, unlisted, and invalid coupon sessions before Stripe", async () => {
    const invalidSessions = [
      createSession({ expiresAt: new Date("2026-11-14T23:59:59.000Z") }),
      createSession({ car: { name: "Toyota Kluger", slug: "toyota-kluger", isListed: false } }),
      createSession({ couponId: "coupon_1", couponDiscountCents: 1_000, discountedBaseRentalSubtotalCents: 9_000 }),
    ]

    for (const [index, session] of invalidSessions.entries()) {
      const fixture = createFixture(session)
      let called = false

      await assert.rejects(
        () =>
          createStripeCheckout(request, {
            dataStore: fixture.dataStore,
            now,
            siteUrl: "https://qldcarhire.com.au",
            async checkoutCreator() {
              called = true
              return hostedCheckout
            },
            logger: { error() {}, info() {} },
          }),
        (error: unknown) => error instanceof ApiError && [404, 409, 410].includes(error.status),
      )

      assert.equal(called, false)
      assert.equal(fixture.state().expired, index === 0)
    }
  })

  it("rejects inconsistent stored pricing before Stripe", async () => {
    const fixture = createFixture(createSession({ amountDueNowCents: 1 }))

    await assert.rejects(
      () =>
        createStripeCheckout(request, {
          dataStore: fixture.dataStore,
          now,
          siteUrl: "https://qldcarhire.com.au",
          checkoutCreator: async () => hostedCheckout,
          logger: { error() {}, info() {} },
        }),
      (error: unknown) => error instanceof ApiError && error.status === 409,
    )

    assert.equal(fixture.state().marks, 0)
  })

  it("rejects paid, cancelled, zero-value, and non-AUD sessions before Stripe", async () => {
    const invalidSessions = [
      createSession({ status: "PAID" }),
      createSession({ status: "CANCELLED" }),
      createSession({ amountDueNowCents: 0 }),
      createSession({ currency: "USD" }),
    ]

    for (const session of invalidSessions) {
      const fixture = createFixture(session)
      let called = false

      await assert.rejects(
        () =>
          createStripeCheckout(request, {
            dataStore: fixture.dataStore,
            now,
            siteUrl: "https://qldcarhire.com.au",
            async checkoutCreator() {
              called = true
              return hostedCheckout
            },
            logger: { error() {}, info() {} },
          }),
        (error: unknown) => error instanceof ApiError && error.status === 409,
      )

      assert.equal(called, false)
    }
  })

  it("returns a safe error and does not persist identifiers when Stripe fails", async () => {
    const fixture = createFixture()

    await assert.rejects(
      () =>
        createStripeCheckout(request, {
          dataStore: fixture.dataStore,
          now,
          siteUrl: "https://qldcarhire.com.au",
          async checkoutCreator() {
            throw new Error("sensitive upstream detail")
          },
          logger: { error() {}, info() {} },
        }),
      (error: unknown) =>
        error instanceof ApiError && error.status === 502 && error.message === "Unable to create secure checkout.",
    )

    assert.equal(fixture.state().marks, 0)
  })

  it("reuses the stored Stripe Checkout Session on repeated clicks", async () => {
    const fixture = createFixture()
    let creates = 0
    const dependencies = {
      dataStore: fixture.dataStore,
      now,
      siteUrl: "https://qldcarhire.com.au",
      async checkoutCreator() {
        creates += 1
        return hostedCheckout
      },
      logger: { error() {}, info() {} },
    }

    const first = await createStripeCheckout(request, dependencies)
    const second = await createStripeCheckout(request, dependencies)

    assert.equal(creates, 1)
    assert.equal(second.checkoutUrl, first.checkoutUrl)
    assert.equal(second.payment.environment, "test")
  })

  it("uses one stable Stripe resource for concurrent clicks", async () => {
    const fixture = createFixture()
    const resources = new Map<string, StripeHostedCheckoutResult>()
    const keys: string[] = []

    async function idempotentCreator(input: StripeHostedCheckoutRequest) {
      keys.push(input.idempotencyKey)
      await Promise.resolve()
      const existing = resources.get(input.idempotencyKey)

      if (existing) return existing
      resources.set(input.idempotencyKey, hostedCheckout)
      return hostedCheckout
    }

    const [first, second] = await Promise.all([
      createStripeCheckout(request, {
        dataStore: fixture.dataStore,
        now,
        siteUrl: "https://qldcarhire.com.au",
        checkoutCreator: idempotentCreator,
        logger: { error() {}, info() {} },
      }),
      createStripeCheckout(request, {
        dataStore: fixture.dataStore,
        now,
        siteUrl: "https://qldcarhire.com.au",
        checkoutCreator: idempotentCreator,
        logger: { error() {}, info() {} },
      }),
    ])

    assert.equal(new Set(keys).size, 1)
    assert.equal(resources.size, 1)
    assert.equal(first.checkoutUrl, second.checkoutUrl)
  })
})
