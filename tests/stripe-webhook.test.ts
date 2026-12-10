import assert from "node:assert/strict"
import { PaymentProvider } from "@prisma/client"
import { describe, it } from "node:test"
import type Stripe from "stripe"
import type {
  PaymentConfirmationDataStore,
  PaymentConfirmationSession,
  ProviderPaymentUpdate,
} from "../lib/services/payment-confirmation"
import { processStripeWebhook } from "../lib/services/stripe-webhook"

interface MemorySession extends PaymentConfirmationSession {
  providerPaymentId: string | null
  providerPaymentStatus: string | null
}

function createMemoryDataStore(options: {
  session?: MemorySession | null
  atomicTransitions?: boolean
  failTransition?: boolean
} = {}) {
  const session =
    options.session === undefined
      ? createSession()
      : options.session
  const events = new Map<string, "PROCESSING" | "PROCESSED" | "FAILED">()
  let mismatches = 0
  let updates = 0
  let couponRedemptions = 0
  let couponReleases = 0
  let failTransition = options.failTransition ?? false

  const dataStore: PaymentConfirmationDataStore = {
    async claimWebhookEvent(input) {
      if (events.has(input.eventId) && events.get(input.eventId) !== "FAILED") return false
      events.set(input.eventId, "PROCESSING")
      return true
    },
    async markWebhookEventProcessed(input) {
      events.set(input.eventId, "PROCESSED")
    },
    async markWebhookEventFailed(input) {
      events.set(input.eventId, "FAILED")
    },
    async getSessionByProviderCheckoutId() {
      return session
    },
    async recordAmountMismatch() {
      mismatches += 1
    },
    async recordAmountMismatchAndMarkProcessed(input) {
      mismatches += 1
      events.set(input.eventId, "PROCESSED")
    },
    async findAlreadyPaidMatchingSession() {
      return null
    },
    async updateSessionForPayment(input) {
      applyPaymentUpdate(session, input.payment, input.nextStatus)
      updates += 1
    },
    async updateSessionForPaymentAndMarkProcessed(input) {
      if (failTransition) {
        throw new Error("transaction rolled back")
      }

      if (options.atomicTransitions && session?.status === "PAID") {
        events.set(input.eventId, "PROCESSED")

        if (
          input.payment.outcome === "PAID" &&
          session.providerPaymentId !== input.payment.paymentId
        ) {
          return {
            outcome: "DUPLICATE_PAYMENT" as const,
            existingPaymentId: session.providerPaymentId,
          }
        }

        return { outcome: "NO_CHANGE" as const }
      }

      applyPaymentUpdate(session, input.payment, input.nextStatus)
      updates += 1
      if (input.payment.outcome === "PAID") couponRedemptions += 1
      if (input.payment.outcome === "CANCELLED") couponReleases += 1
      events.set(input.eventId, "PROCESSED")
      return { outcome: "APPLIED" as const }
    },
  }

  return {
    dataStore,
    setFailTransition(value: boolean) {
      failTransition = value
    },
    state: () => ({
      session,
      events,
      mismatches,
      updates,
      couponRedemptions,
      couponReleases,
    }),
  }
}

function createSession(overrides: Partial<MemorySession> = {}): MemorySession {
  return {
    id: "checkout_internal_1",
    status: "PAYMENT_STARTED",
    carId: "car_1",
    currency: "AUD",
    pickupDate: "2026-12-01",
    pickupTime: "09:00",
    returnDate: "2026-12-04",
    returnTime: "09:00",
    amountDueNowCents: 12_100,
    customerEmail: "jane@example.com",
    confirmationNumber: "QCH-20261115-ABC123",
    providerPaymentId: null,
    providerPaymentStatus: null,
    ...overrides,
  }
}

function applyPaymentUpdate(
  session: MemorySession | null,
  payment: ProviderPaymentUpdate,
  nextStatus: PaymentConfirmationSession["status"],
) {
  if (!session) return
  session.status = nextStatus

  if (!(session.status === "PAID" && payment.outcome !== "PAID")) {
    session.providerPaymentId = payment.paymentId || session.providerPaymentId
    session.providerPaymentStatus = payment.status
  }
}

describe("Stripe webhook reconciliation", () => {
  it("marks paid Checkout complete and keeps declined or abandoned attempts unconfirmed", async () => {
    const paidFixture = createMemoryDataStore()
    let emails = 0

    const paidResult = await processStripeWebhook(createEvent({ paymentStatus: "paid" }), {
      dataStore: paidFixture.dataStore,
      async confirmationEmailSender() {
        emails += 1
      },
      logger: silentLogger,
    })

    assert.equal(paidResult.processed, true)
    assert.equal(paidFixture.state().session?.status, "PAID")
    assert.equal(emails, 1)

    const unpaidFixture = createMemoryDataStore()
    let unpaidEmails = 0
    const unpaidResult = await processStripeWebhook(
      createEvent({ eventId: "evt_unpaid", paymentStatus: "unpaid" }),
      {
        dataStore: unpaidFixture.dataStore,
        confirmationEmailSender: async () => {
          unpaidEmails += 1
        },
        logger: silentLogger,
      },
    )

    assert.equal(unpaidResult.processed, true)
    assert.equal(unpaidFixture.state().session?.status, "PAYMENT_STARTED")
    assert.equal(unpaidFixture.state().couponRedemptions, 0)
    assert.equal(unpaidEmails, 0)
  })

  it("claims duplicate and concurrent deliveries exactly once", async () => {
    const fixture = createMemoryDataStore()
    const event = createEvent({ eventId: "evt_duplicate" })
    const [first, second] = await Promise.all([
      processStripeWebhook(event, {
        dataStore: fixture.dataStore,
        confirmationEmailSender: noopConfirmationEmailSender,
        logger: silentLogger,
      }),
      processStripeWebhook(event, {
        dataStore: fixture.dataStore,
        confirmationEmailSender: noopConfirmationEmailSender,
        logger: silentLogger,
      }),
    ])

    assert.equal([first, second].filter((result) => result.processed).length, 1)
    assert.equal([first, second].filter((result) => result.reason === "duplicate-event").length, 1)
    assert.equal(fixture.state().updates, 1)
  })

  it("uses a duplicate paid event to recover confirmation emails after payment was committed", async () => {
    const fixture = createMemoryDataStore({
      session: createSession({ status: "PAID", providerPaymentId: "pi_test" }),
    })
    const event = createEvent({ eventId: "evt_email_recovery", paymentIntentId: "pi_test" })

    await fixture.dataStore.claimWebhookEvent({
      provider: PaymentProvider.STRIPE,
      eventId: event.id,
      type: event.type,
      paymentId: "pi_test",
      providerCheckoutId: "cs_test",
    })
    await fixture.dataStore.markWebhookEventProcessed({
      provider: PaymentProvider.STRIPE,
      eventId: event.id,
      checkoutSessionId: "checkout_internal_1",
      processedAt: new Date(),
    })

    let emails = 0
    const result = await processStripeWebhook(event, {
      dataStore: fixture.dataStore,
      confirmationEmailSender: async () => {
        emails += 1
      },
      logger: silentLogger,
    })

    assert.equal(result.reason, "duplicate-event")
    assert.equal(emails, 1)
    assert.equal(fixture.state().updates, 0)
  })

  it("keeps duplicate paid webhook delivery retryable while an email claim is unfinished", async () => {
    const fixture = createMemoryDataStore({
      session: createSession({ status: "PAID", providerPaymentId: "pi_test" }),
    })
    const event = createEvent({ eventId: "evt_email_claim_recovery", paymentIntentId: "pi_test" })

    await fixture.dataStore.claimWebhookEvent({
      provider: PaymentProvider.STRIPE,
      eventId: event.id,
      type: event.type,
      paymentId: "pi_test",
      providerCheckoutId: "cs_test",
    })
    await fixture.dataStore.markWebhookEventProcessed({
      provider: PaymentProvider.STRIPE,
      eventId: event.id,
      checkoutSessionId: "checkout_internal_1",
      processedAt: new Date(),
    })

    await assert.rejects(
      () =>
        processStripeWebhook(event, {
          dataStore: fixture.dataStore,
          async confirmationEmailSender() {
            return {
              customer: { sent: false, skippedReason: "already-claimed" as const },
              owner: { sent: false, skippedReason: "already-sent" as const },
            }
          },
          logger: silentLogger,
        }),
      /could not be delivered/,
    )

    assert.equal(fixture.state().session?.status, "PAID")
    assert.equal(fixture.state().couponRedemptions, 0)
  })

  it("records wrong amounts and currencies without confirming payment", async () => {
    for (const event of [
      createEvent({ eventId: "evt_wrong_amount", amountTotal: 12_099 }),
      createEvent({ eventId: "evt_wrong_currency", currency: "usd" }),
    ]) {
      const fixture = createMemoryDataStore()
      const result = await processStripeWebhook(event, {
        dataStore: fixture.dataStore,
        logger: silentLogger,
      })

      assert.equal(result.processed, false)
      assert.equal(result.reason, "amount-mismatch")
      assert.equal(fixture.state().session?.status, "PAYMENT_STARTED")
      assert.equal(fixture.state().mismatches, 1)
    }
  })

  it("acknowledges an unknown checkout without changing payment state", async () => {
    const fixture = createMemoryDataStore({ session: null })
    const result = await processStripeWebhook(createEvent({ eventId: "evt_unknown" }), {
      dataStore: fixture.dataStore,
      logger: silentLogger,
    })

    assert.equal(result.processed, false)
    assert.equal(result.reason, "unknown-order")
    assert.equal(fixture.state().events.get("evt_unknown"), "PROCESSED")
  })

  it("requires matching internal references and a PaymentIntent for successful events", async () => {
    const invalidReferenceFixture = createMemoryDataStore()
    const invalidReference = await processStripeWebhook(
      createEvent({ eventId: "evt_bad_reference", metadataPublicId: "cs_different" }),
      { dataStore: invalidReferenceFixture.dataStore, logger: silentLogger },
    )
    assert.equal(invalidReference.reason, "invalid-reference")
    assert.equal(invalidReferenceFixture.state().updates, 0)

    const missingPaymentFixture = createMemoryDataStore()
    const missingPayment = await processStripeWebhook(
      createEvent({ eventId: "evt_no_pi", paymentIntentId: null }),
      { dataStore: missingPaymentFixture.dataStore, logger: silentLogger },
    )
    assert.equal(missingPayment.reason, "invalid-reference")
    assert.equal(missingPaymentFixture.state().updates, 0)

    const wrongPaymentFixture = createMemoryDataStore({
      atomicTransitions: true,
      session: createSession({ status: "PAID", providerPaymentId: "pi_expected" }),
    })
    const wrongPayment = await processStripeWebhook(
      createEvent({ eventId: "evt_wrong_pi", paymentIntentId: "pi_other" }),
      { dataStore: wrongPaymentFixture.dataStore, logger: silentLogger },
    )
    assert.equal(wrongPayment.reason, "duplicate-completed-payment")
    assert.equal(wrongPaymentFixture.state().updates, 0)
  })

  it("does not regress a paid checkout when an expired event arrives later", async () => {
    const fixture = createMemoryDataStore()
    await processStripeWebhook(createEvent({ eventId: "evt_paid_first" }), {
      dataStore: fixture.dataStore,
      confirmationEmailSender: noopConfirmationEmailSender,
      logger: silentLogger,
    })
    await processStripeWebhook(
      createEvent({
        eventId: "evt_expired_late",
        eventType: "checkout.session.expired",
        paymentStatus: "unpaid",
        paymentIntentId: null,
      }),
      { dataStore: fixture.dataStore, logger: silentLogger },
    )

    assert.equal(fixture.state().session?.status, "PAID")
    assert.match(fixture.state().session?.providerPaymentStatus ?? "", /completed/)
  })

  it("handles asynchronous success and failure without treating failure as paid", async () => {
    const succeededFixture = createMemoryDataStore()
    await processStripeWebhook(
      createEvent({
        eventId: "evt_async_succeeded",
        eventType: "checkout.session.async_payment_succeeded",
      }),
      {
        dataStore: succeededFixture.dataStore,
        confirmationEmailSender: noopConfirmationEmailSender,
        logger: silentLogger,
      },
    )
    assert.equal(succeededFixture.state().session?.status, "PAID")

    const failedFixture = createMemoryDataStore()
    await processStripeWebhook(
      createEvent({
        eventId: "evt_async_failed",
        eventType: "checkout.session.async_payment_failed",
        paymentStatus: "unpaid",
      }),
      { dataStore: failedFixture.dataStore, logger: silentLogger },
    )
    assert.equal(failedFixture.state().session?.status, "PAYMENT_STARTED")
  })

  it("propagates a database failure and safely processes Stripe's retry", async () => {
    const fixture = createMemoryDataStore()
    const claimWebhookEvent = fixture.dataStore.claimWebhookEvent.bind(fixture.dataStore)
    let databaseAvailable = false
    fixture.dataStore.claimWebhookEvent = async (input) => {
      if (!databaseAvailable) throw new Error("database unavailable")
      return claimWebhookEvent(input)
    }
    const event = createEvent({ eventId: "evt_db_failure" })

    await assert.rejects(
      () => processStripeWebhook(event, {
        dataStore: fixture.dataStore,
        logger: silentLogger,
      }),
      /database unavailable/,
    )

    databaseAvailable = true
    const retry = await processStripeWebhook(event, {
      dataStore: fixture.dataStore,
      confirmationEmailSender: noopConfirmationEmailSender,
      logger: silentLogger,
    })

    assert.equal(retry.processed, true)
    assert.equal(fixture.state().session?.status, "PAID")
    assert.equal(fixture.state().couponRedemptions, 1)
  })

  it("serializes two different successful payments and preserves the first", async () => {
    const fixture = createMemoryDataStore({ atomicTransitions: true })
    let emails = 0
    const sender = async () => {
      emails += 1
    }

    const [first, second] = await Promise.all([
      processStripeWebhook(
        createEvent({ eventId: "evt_payment_one", paymentIntentId: "pi_one" }),
        { dataStore: fixture.dataStore, confirmationEmailSender: sender, logger: silentLogger },
      ),
      processStripeWebhook(
        createEvent({ eventId: "evt_payment_two", paymentIntentId: "pi_two" }),
        { dataStore: fixture.dataStore, confirmationEmailSender: sender, logger: silentLogger },
      ),
    ])

    assert.equal(fixture.state().session?.status, "PAID")
    assert.ok(
      ["pi_one", "pi_two"].includes(fixture.state().session?.providerPaymentId ?? ""),
    )
    assert.equal(fixture.state().couponRedemptions, 1)
    assert.equal(emails, 1)
    assert.equal([first, second].filter((result) => result.processed).length, 1)
    assert.equal(
      [first, second].filter((result) => result.reason === "duplicate-completed-payment").length,
      1,
    )
  })

  it("does not redeem twice for separate success events referencing the same payment", async () => {
    const fixture = createMemoryDataStore({ atomicTransitions: true })
    let emails = 0
    let emailClaimed = false
    const sender = async () => {
      if (emailClaimed) {
        return {
          customer: { sent: false, skippedReason: "already-sent" as const },
          owner: { sent: false, skippedReason: "already-sent" as const },
        }
      }

      emailClaimed = true
      emails += 1
      return { customer: { sent: true }, owner: { sent: true } }
    }

    await processStripeWebhook(
      createEvent({ eventId: "evt_completed", paymentIntentId: "pi_same" }),
      {
        dataStore: fixture.dataStore,
        confirmationEmailSender: sender,
        logger: silentLogger,
      },
    )
    await processStripeWebhook(
      createEvent({
        eventId: "evt_async_same",
        eventType: "checkout.session.async_payment_succeeded",
        paymentIntentId: "pi_same",
      }),
      {
        dataStore: fixture.dataStore,
        confirmationEmailSender: sender,
        logger: silentLogger,
      },
    )

    assert.equal(fixture.state().couponRedemptions, 1)
    assert.equal(emails, 1)
  })

  it("rolls back payment and coupon state when the transactional transition fails", async () => {
    const fixture = createMemoryDataStore({ atomicTransitions: true, failTransition: true })
    let emails = 0
    const event = createEvent({ eventId: "evt_rollback", paymentIntentId: "pi_rollback" })

    await assert.rejects(
      () =>
        processStripeWebhook(event, {
          dataStore: fixture.dataStore,
          confirmationEmailSender: async () => {
            emails += 1
          },
          logger: silentLogger,
        }),
      /transaction rolled back/,
    )

    assert.equal(fixture.state().session?.status, "PAYMENT_STARTED")
    assert.equal(fixture.state().session?.providerPaymentId, null)
    assert.equal(fixture.state().couponRedemptions, 0)
    assert.equal(fixture.state().events.get("evt_rollback"), "FAILED")
    assert.equal(emails, 0)

    fixture.setFailTransition(false)
    await processStripeWebhook(event, {
      dataStore: fixture.dataStore,
      confirmationEmailSender: async () => {
        emails += 1
      },
      logger: silentLogger,
    })

    assert.equal(fixture.state().session?.status, "PAID")
    assert.equal(fixture.state().couponRedemptions, 1)
    assert.equal(emails, 1)
  })

  it("records payment before attempting email and keeps PAID when email fails", async () => {
    const fixture = createMemoryDataStore({ atomicTransitions: true })
    const event = createEvent({ eventId: "evt_email_failure" })

    await assert.rejects(
      () =>
        processStripeWebhook(event, {
          dataStore: fixture.dataStore,
          async confirmationEmailSender() {
            throw new Error("email unavailable")
          },
          logger: silentLogger,
        }),
      /email unavailable/,
    )

    assert.equal(fixture.state().session?.status, "PAID")
    assert.equal(fixture.state().events.get("evt_email_failure"), "FAILED")
    assert.equal(fixture.state().couponRedemptions, 1)

    let retryEmails = 0
    const retry = await processStripeWebhook(event, {
      dataStore: fixture.dataStore,
      async confirmationEmailSender() {
        retryEmails += 1
      },
      logger: silentLogger,
    })

    assert.equal(retry.processed, true)
    assert.equal(fixture.state().session?.status, "PAID")
    assert.equal(fixture.state().events.get("evt_email_failure"), "PROCESSED")
    assert.equal(fixture.state().couponRedemptions, 1)
    assert.equal(retryEmails, 1)
  })

  it("releases coupons only for expired checkouts that are not already paid", async () => {
    const unpaidFixture = createMemoryDataStore({ atomicTransitions: true })
    await processStripeWebhook(
      createEvent({
        eventId: "evt_expired_unpaid",
        eventType: "checkout.session.expired",
        paymentStatus: "unpaid",
        paymentIntentId: null,
      }),
      { dataStore: unpaidFixture.dataStore, logger: silentLogger },
    )
    assert.equal(unpaidFixture.state().session?.status, "CANCELLED")
    assert.equal(unpaidFixture.state().couponReleases, 1)

    const paidFixture = createMemoryDataStore({
      atomicTransitions: true,
      session: createSession({ status: "PAID", providerPaymentId: "pi_paid" }),
    })
    await processStripeWebhook(
      createEvent({
        eventId: "evt_expired_paid",
        eventType: "checkout.session.expired",
        paymentStatus: "unpaid",
        paymentIntentId: null,
      }),
      { dataStore: paidFixture.dataStore, logger: silentLogger },
    )
    assert.equal(paidFixture.state().session?.status, "PAID")
    assert.equal(paidFixture.state().couponReleases, 0)
  })
})

function createEvent(input: {
  eventId?: string
  eventType?: Stripe.Event.Type
  paymentStatus?: Stripe.Checkout.Session.PaymentStatus
  amountTotal?: number
  currency?: string
  paymentIntentId?: string | null
  metadataPublicId?: string
} = {}) {
  const publicId = "cs_internal_public"
  const event = {
    id: input.eventId ?? "evt_paid",
    object: "event",
    api_version: "2026-09-30.endive",
    created: 1_795_000_000,
    data: {
      object: {
        id: "cs_stripe_hosted",
        object: "checkout.session",
        amount_total: input.amountTotal ?? 12_100,
        currency: input.currency ?? "aud",
        client_reference_id: publicId,
        metadata: {
          checkout_public_id: input.metadataPublicId ?? publicId,
          checkout_internal_id: "checkout_internal_1",
          confirmation_number: "QCH-20261115-ABC123",
        },
        payment_intent: input.paymentIntentId === undefined ? "pi_paid" : input.paymentIntentId,
        payment_status: input.paymentStatus ?? "paid",
      },
    },
    livemode: false,
    pending_webhooks: 1,
    request: { id: null, idempotency_key: null },
    type: input.eventType ?? "checkout.session.completed",
  }

  return event as unknown as Stripe.Event
}

const silentLogger = {
  error() {},
  info() {},
}
const noopConfirmationEmailSender = async () => undefined
