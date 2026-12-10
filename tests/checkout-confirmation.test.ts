import assert from "node:assert/strict"
import { PaymentProvider } from "@prisma/client"
import { describe, it } from "node:test"
import { ApiError } from "../lib/api"
import {
  getCheckoutConfirmation,
  type CheckoutConfirmationSession,
} from "../lib/services/checkout-confirmation"

const publicId = "cs_stripe_confirmation"
const accessToken = "at_stripe_confirmation"

function createSession(
  overrides: Partial<CheckoutConfirmationSession> = {},
): CheckoutConfirmationSession {
  return {
    publicId,
    accessToken,
    confirmationNumber: "QCH-20261115-ABC123",
    status: "PAYMENT_STARTED",
    currency: "AUD",
    pickupDate: "2026-12-01",
    pickupTime: "09:00",
    returnDate: "2026-12-08",
    returnTime: "09:00",
    pickupLocation: "Surfers Paradise",
    returnLocation: null,
    sameReturnLocation: true,
    rentalDays: 7,
    couponCode: "REGULAR20",
    couponDiscountCents: 2_000,
    subtotalExGstCents: 9_000,
    gstRatePercent: 10,
    gstCents: 900,
    totalIncGstCents: 9_900,
    grandTotalCents: 9_900,
    amountDueNowCents: 2_475,
    remainingBalanceCents: 7_425,
    paymentOption: "DEPOSIT_25",
    paymentProvider: PaymentProvider.STRIPE,
    providerCheckoutId: "cs_test_hosted_1",
    car: { name: "Toyota Kluger" },
    ...overrides,
  }
}

describe("provider-neutral checkout confirmation", () => {
  it("keeps a Stripe redirect pending until a trusted webhook records payment", async () => {
    const confirmation = await getCheckoutConfirmation(
      {
        sessionId: publicId,
        accessToken,
        success: "true",
        paymentStatus: "paid",
      },
      {
        dataStore: {
          async getSession(input) {
            assert.deepEqual(input, { publicId, accessToken })
            return createSession()
          },
        },
      },
    )

    assert.equal(confirmation.status, "PAYMENT_STARTED")
    assert.equal(confirmation.paymentProvider, PaymentProvider.STRIPE)
    assert.equal(confirmation.paymentReference, "cs_test_hosted_1")
  })

  it("requires both the checkout ID and secret access token", async () => {
    for (const searchParams of [
      { sessionId: publicId },
      { accessToken },
      { sessionId: publicId, accessToken: "at_wrong_token" },
      { sessionId: "cs_other", accessToken },
      { sessionId: "invalid", accessToken },
    ]) {
      await assert.rejects(
        () =>
          getCheckoutConfirmation(searchParams, {
            dataStore: {
              async getSession(input) {
                return input.publicId === publicId && input.accessToken === accessToken
                  ? createSession()
                  : null
              },
            },
          }),
        (error: unknown) => error instanceof ApiError && error.status === 404,
      )
    }
  })

  it("returns trusted Stripe payment and pricing details after the webhook", async () => {
    const confirmation = await getCheckoutConfirmation(
      { sessionId: publicId, accessToken },
      {
        dataStore: {
          async getSession() {
            return createSession({
              status: "PAID",
            })
          },
        },
      },
    )

    assert.equal(confirmation.status, "PAID")
    assert.equal(confirmation.gstCents, 900)
    assert.equal(confirmation.totalIncGstCents, 9_900)
    assert.equal(confirmation.amountDueNowCents, 2_475)
    assert.equal(confirmation.remainingBalanceCents, 7_425)
    assert.equal("customerDetails" in confirmation, false)
  })
})
