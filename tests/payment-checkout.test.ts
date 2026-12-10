import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { ApiError } from "../lib/api"
import { createPaymentCheckout } from "../lib/services/payment-checkout"

const authorizedInput = {
  checkoutSessionId: "cs_payment_dispatch",
  accessToken: "at_payment_dispatch",
}

describe("provider-neutral checkout dispatch", () => {
  it("rejects an invalid checkout access token before calling a provider", async () => {
    let providerCalled = false

    await assert.rejects(
      () =>
        createPaymentCheckout(authorizedInput, {
          async authorize() {
            return false
          },
          async stripeCheckoutCreator() {
            providerCalled = true
            throw new Error("must not run")
          },
        }),
      (error: unknown) => error instanceof ApiError && error.status === 404,
    )

    assert.equal(providerCalled, false)
  })

  it("dispatches Stripe without accepting browser payment values", async () => {
    let received: unknown
    const result = await createPaymentCheckout(
      {
        ...authorizedInput,
        amountDueNowCents: 1,
        currency: "USD",
        subtotalExGstCents: 1,
        gstRatePercent: 0,
        gstCents: 0,
        totalIncGstCents: 1,
        grandTotalCents: 1,
        paymentOption: "FULL",
        depositPercent: 1,
        remainingBalanceCents: 0,
        couponDiscountCents: 999_999,
      },
      {
        async authorize() {
          return true
        },
        async stripeCheckoutCreator(input) {
          received = input
          return {
            checkoutUrl: "https://checkout.stripe.test/cs_test",
            checkoutSession: {
              id: authorizedInput.checkoutSessionId,
              confirmationNumber: "QCH-20261115-ABC123",
              status: "PAYMENT_STARTED",
              expiresAt: "2026-11-15T01:00:00.000Z",
            },
            payment: { provider: "STRIPE", environment: "test" },
          }
        },
      },
    )

    assert.deepEqual(received, authorizedInput)
    assert.equal(result.payment.provider, "STRIPE")
  })

})
