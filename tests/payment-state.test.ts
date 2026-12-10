import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { ApiError } from "../lib/api"
import {
  assertCheckoutPaymentAmount,
  buildPaidReservationKey,
  getNextCheckoutPaymentState,
  paymentAmountMatches,
  shouldDispatchConfirmationEmail,
} from "../lib/services/payment-state"

describe("provider-neutral payment state", () => {
  it("validates positive AUD integer-cent checkout amounts", () => {
    assert.doesNotThrow(() => assertCheckoutPaymentAmount({ amountDueNowCents: 15_001, currency: "AUD" }))

    for (const expectation of [
      { amountDueNowCents: 0, currency: "AUD" },
      { amountDueNowCents: -1, currency: "AUD" },
      { amountDueNowCents: 1.5, currency: "AUD" },
      { amountDueNowCents: 15_001, currency: "USD" },
    ]) {
      assert.throws(
        () => assertCheckoutPaymentAmount(expectation),
        (error: unknown) => error instanceof ApiError && error.status === 409,
      )
    }
  })

  it("requires exact authoritative amount and currency matches", () => {
    const expected = { amountDueNowCents: 7_425, currency: "AUD" }

    assert.equal(paymentAmountMatches(expected, { amountCents: 7_425, currency: "AUD" }), true)
    assert.equal(paymentAmountMatches(expected, { amountCents: 7_424, currency: "AUD" }), false)
    assert.equal(paymentAmountMatches(expected, { amountCents: 7_425, currency: "USD" }), false)
  })

  it("allows final payment states to advance without regressing paid sessions", () => {
    assert.equal(getNextCheckoutPaymentState("PAYMENT_STARTED", "PAID"), "PAID")
    assert.equal(getNextCheckoutPaymentState("PAYMENT_STARTED", "CANCELLED"), "CANCELLED")
    assert.equal(getNextCheckoutPaymentState("PAYMENT_STARTED", "FAILED"), "PAYMENT_STARTED")
    assert.equal(getNextCheckoutPaymentState("PAID", "FAILED"), "PAID")
    assert.equal(getNextCheckoutPaymentState("PAID", "CANCELLED"), "PAID")
  })

  it("builds a deterministic paid-reservation identity independent of email casing", () => {
    const input = {
      carId: "car_1",
      pickupDate: "2026-12-01",
      pickupTime: "09:00",
      returnDate: "2026-12-04",
      returnTime: "09:00",
      amountDueNowCents: 9_900,
      currency: "AUD",
    }

    assert.equal(
      buildPaidReservationKey({ ...input, customerEmail: " Customer@Example.com " }),
      buildPaidReservationKey({ ...input, customerEmail: "customer@example.com" }),
    )
  })

  it("dispatches confirmation email only for successful payment outcomes", () => {
    assert.equal(shouldDispatchConfirmationEmail("PAID"), true)
    assert.equal(shouldDispatchConfirmationEmail("PENDING"), false)
    assert.equal(shouldDispatchConfirmationEmail("FAILED"), false)
    assert.equal(shouldDispatchConfirmationEmail("CANCELLED"), false)
  })
})
