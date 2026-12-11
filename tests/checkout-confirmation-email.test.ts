import assert from "node:assert/strict"
import { describe, it } from "node:test"
import {
  buildCheckoutConfirmationEmail,
  buildOwnerBookingNotificationEmail,
  sendCheckoutConfirmationEmailForSession,
  sendCheckoutNotificationEmailsForSession,
  sendOwnerBookingNotificationEmailForSession,
} from "../lib/services/checkout-confirmation-email"

const paidSession = {
  id: "checkout_internal_id",
  publicId: "cs_paid_test",
  accessToken: "at_paid_access_token",
  confirmationNumber: "QCH-20260915-ABC123",
  status: "PAID" as const,
  currency: "AUD",
  pickupDate: "2026-09-16",
  pickupTime: "09:00",
  returnDate: "2026-09-19",
  returnTime: "09:00",
  pickupLocation: "Gold Coast Airport",
  returnLocation: null,
  sameReturnLocation: true,
  rentalDays: 3,
  dailyRateCents: 6000,
  baseRentalSubtotalCents: 18000,
  couponCode: null,
  couponDiscountCents: 0,
  extrasTotalCents: 3600,
  coverageTotalCents: 11000,
  subtotalExGstCents: 32600,
  gstRatePercent: 10,
  gstCents: 3260,
  totalIncGstCents: 35860,
  grandTotalCents: 35860,
  amountDueNowCents: 8965,
  remainingBalanceCents: 26895,
  paymentOption: "DEPOSIT_25" as const,
  quoteSnapshot: {
    rateType: "DAILY",
    baseRateCents: 6000,
    rentalSubtotalCents: 18000,
    extras: [
      {
        name: "Child seat",
        pricingType: "PER_DAY",
        unitAmountCents: 1200,
        quantity: 3,
        lineTotalCents: 3600,
      },
    ],
    coverage: {
      label: "Excess reduced to AUD $1,000",
    },
  },
  customerDetails: {
    fullName: "Jane Driver",
    email: "jane@example.com",
    phone: "+61400111222",
    countryOfOrigin: "AU",
    city: "Gold Coast",
    addressLine: "1 Test Street",
    comments: "Meet at arrivals.",
  },
  paymentProvider: "STRIPE" as const,
  providerCheckoutId: "cs_test_checkout",
  providerPaymentId: "pi_test_payment",
  paidAt: new Date("2026-09-15T00:05:00.000Z"),
  confirmationEmailStatus: null,
  ownerEmailStatus: null,
  car: {
    name: "Citroen C2",
    brand: "Citroen",
    year: 2016,
    specification: {
      type: "Hatchback Cars",
      mileage: "200 km/day",
      engineSize: "1.4L",
      fuelType: "Petrol",
      bluetooth: true,
      cruiseControl: false,
      aux: true,
      usb: true,
      seatingCapacity: 4,
      luggage: 2,
      navigation: false,
      sunRoof: false,
      reverseCamera: false,
      parkingSensor: "Rear",
    },
    includes: {
      securityAmount: "AUD 3,000",
      deliveryCharges: "$70",
      freeCancellation: true,
      freeDelivery30Days: false,
      support24x7: true,
      paymentType: "Partial prepayment",
    },
  },
}

describe("checkout confirmation email", () => {
  it("builds a themed confirmation email from the trusted paid session", () => {
    const previousSiteUrl = process.env.NEXT_PUBLIC_SITE_URL
    process.env.NEXT_PUBLIC_SITE_URL = "https://qldcarhire.test"

    try {
      const email = buildCheckoutConfirmationEmail(paidSession)

      assert.equal(email.to, "jane@example.com")
      assert.equal(email.subject, "Queensland Car Rental confirmation QCH-20260915-ABC123")
      assert.match(email.html, /Payment confirmed/)
      assert.match(email.html, /QCH-20260915-ABC123/)
      assert.match(email.html, /2016 Citroen Citroen C2/)
      assert.match(email.html, /Child seat/)
      assert.match(email.html, /AUD 326/)
      assert.match(email.html, /Rental rate/)
      assert.match(email.html, /AUD 60 \/ day/)
      assert.match(email.html, /GST \(10%\)/)
      assert.match(email.html, /AUD 89\.65/)
      assert.match(email.html, /Delivery charges: \$70/)
      assert.match(email.text, /Delivery charges: \$70/)
      assert.match(email.html, /Excess reduced to AUD \$1,000/)
      assert.match(
        email.html,
        /https:\/\/qldcarhire\.test\/checkout\/confirmation\?sessionId=cs_paid_test&amp;accessToken=at_paid_access_token/
      )
      assert.doesNotMatch(email.text, /Stripe receipt/i)
      assert.doesNotMatch(email.html, /Stripe receipt/i)
    } finally {
      restoreEnv("NEXT_PUBLIC_SITE_URL", previousSiteUrl)
    }
  })

  it("includes the trusted coupon breakdown in customer and owner emails", () => {
    const couponSession = {
      ...paidSession,
      couponCode: "REGULAR20",
      couponDiscountCents: 3600,
    }
    const customerEmail = buildCheckoutConfirmationEmail(couponSession)
    const ownerEmail = buildOwnerBookingNotificationEmail(couponSession, undefined, "owner@example.com")

    assert.match(customerEmail.html, /Coupon \(REGULAR20\)/)
    assert.match(customerEmail.text, /Coupon \(REGULAR20\): -AUD 36/)
    assert.match(ownerEmail.html, /Coupon \(REGULAR20\)/)
    assert.match(ownerEmail.text, /Coupon \(REGULAR20\): -AUD 36/)
  })

  it("uses the immutable checkout car snapshot after the live car record changes", () => {
    const snapshotSession = {
      ...paidSession,
      quoteSnapshot: {
        ...paidSession.quoteSnapshot,
        car: {
          ...paidSession.car,
          name: "Booked Vehicle",
          includes: {
            ...paidSession.car.includes,
            deliveryCharges: "$40",
          },
        },
      },
      car: {
        ...paidSession.car,
        name: "Renamed Vehicle",
        includes: {
          ...paidSession.car.includes,
          deliveryCharges: "$999",
        },
      },
    }

    const email = buildCheckoutConfirmationEmail(snapshotSession)

    assert.match(email.text, /Booked Vehicle/)
    assert.match(email.text, /Delivery charges: \$40/)
    assert.doesNotMatch(email.text, /Renamed Vehicle/)
    assert.doesNotMatch(email.text, /\$999/)
  })

  it("builds a themed owner notification email with customer, rental, extras, and payment details", () => {
    const previousSiteUrl = process.env.NEXT_PUBLIC_SITE_URL
    const previousOwnerEmail = process.env.CLOUDFLARE_OWNER_NOTIFICATION_EMAIL
    process.env.NEXT_PUBLIC_SITE_URL = "https://qldcarhire.test"
    process.env.CLOUDFLARE_OWNER_NOTIFICATION_EMAIL = "owner@example.com,Narutospeakingtt@gmail.com"

    try {
      const email = buildOwnerBookingNotificationEmail(paidSession)

      assert.deepEqual(email.to, ["owner@example.com", "Narutospeakingtt@gmail.com"])
      assert.equal(email.replyTo, "jane@example.com")
      assert.equal(email.subject, "New paid booking QCH-20260915-ABC123")
      assert.match(email.html, /New paid booking/)
      assert.match(email.html, /Jane Driver/)
      assert.match(email.html, /jane@example.com/)
      assert.match(email.html, /Country of origin/)
      assert.match(email.text, /Country of origin: AU/)
      assert.match(email.text, /Comments: Meet at arrivals\./)
      assert.match(email.html, /Child seat/)
      assert.match(email.html, /Delivery charges: \$70/)
      assert.match(email.text, /Delivery charges: \$70/)
      assert.match(email.html, /AUD 326/)
      assert.match(email.text, /Rental rate: AUD 60 \/ day/)
      assert.match(email.html, /Partial prepayment 25%/)
      assert.doesNotMatch(email.text, /Stripe receipt/i)
      assert.doesNotMatch(email.html, /Stripe receipt/i)
    } finally {
      restoreEnv("NEXT_PUBLIC_SITE_URL", previousSiteUrl)
      restoreEnv("CLOUDFLARE_OWNER_NOTIFICATION_EMAIL", previousOwnerEmail)
    }
  })

  it("sends once after a paid session is claimed", async () => {
    const calls: unknown[] = []
    const marks: string[] = []

    const result = await sendCheckoutConfirmationEmailForSession("checkout_internal_id", {
      now: new Date("2026-09-15T00:06:00.000Z"),
      dataStore: {
        async getPaidSession(sessionId) {
          assert.equal(sessionId, "checkout_internal_id")
          return paidSession
        },
        async claimSend(sessionId, recipient) {
          assert.equal(sessionId, "checkout_internal_id")
          assert.equal(recipient, "jane@example.com")
          marks.push("claimed")
          return true
        },
        async markSent(sessionId, sendResult) {
          assert.equal(sessionId, "checkout_internal_id")
          assert.equal(sendResult.messageId, "email_test")
          marks.push("sent")
        },
        async markFailed() {
          throw new Error("Email send should not fail.")
        },
      },
      async emailSender(input) {
        calls.push(input)
        return {
          messageId: "email_test",
          delivered: ["jane@example.com"],
          queued: [],
        }
      },
    })

    assert.deepEqual(result, { sent: true })
    assert.equal(calls.length, 1)
    assert.deepEqual(marks, ["claimed", "sent"])
  })

  it("does not send again when another webhook already claimed the email", async () => {
    const result = await sendCheckoutConfirmationEmailForSession("checkout_internal_id", {
      dataStore: {
        async getPaidSession() {
          return paidSession
        },
        async claimSend() {
          return false
        },
        async markSent() {
          throw new Error("Already claimed emails should not be marked sent.")
        },
        async markFailed() {
          throw new Error("Already claimed emails should not be marked failed.")
        },
      },
      async emailSender() {
        throw new Error("Already claimed emails should not be sent.")
      },
    })

    assert.deepEqual(result, { sent: false, skippedReason: "already-claimed" })
  })

  it("treats an already-sent customer email as successfully finalized", async () => {
    const result = await sendCheckoutConfirmationEmailForSession("checkout_internal_id", {
      dataStore: {
        async getPaidSession() {
          return { ...paidSession, confirmationEmailStatus: "SENT" as const }
        },
        async claimSend() {
          throw new Error("Sent emails must not be claimed again.")
        },
        async markSent() {
          throw new Error("Sent emails must not be marked again.")
        },
        async markFailed() {
          throw new Error("Sent emails must not be marked failed.")
        },
      },
      async emailSender() {
        throw new Error("Sent emails must not be delivered again.")
      },
    })

    assert.deepEqual(result, { sent: false, skippedReason: "already-sent" })
  })

  it("sends the owner notification once using separate owner email tracking", async () => {
    const previousOwnerEmail = process.env.CLOUDFLARE_OWNER_NOTIFICATION_EMAIL
    process.env.CLOUDFLARE_OWNER_NOTIFICATION_EMAIL = "owner@example.com,Narutospeakingtt@gmail.com"
    const calls: unknown[] = []
    const marks: string[] = []

    try {
      const result = await sendOwnerBookingNotificationEmailForSession("checkout_internal_id", {
        now: new Date("2026-09-15T00:06:00.000Z"),
        dataStore: {
          async getPaidSession(sessionId) {
            assert.equal(sessionId, "checkout_internal_id")
            return paidSession
          },
          async claimSend() {
            throw new Error("Owner notification must not use customer email claim fields.")
          },
          async markSent() {
            throw new Error("Owner notification must not use customer sent fields.")
          },
          async markFailed() {
            throw new Error("Owner notification must not use customer failed fields.")
          },
          async claimOwnerSend(sessionId, recipient) {
            assert.equal(sessionId, "checkout_internal_id")
            assert.equal(recipient, "owner@example.com, Narutospeakingtt@gmail.com")
            marks.push("owner-claimed")
            return true
          },
          async markOwnerSent(sessionId, sendResult) {
            assert.equal(sessionId, "checkout_internal_id")
            assert.equal(sendResult.messageId, "owner_email_test")
            marks.push("owner-sent")
          },
          async markOwnerFailed() {
            throw new Error("Owner email send should not fail.")
          },
        },
        async emailSender(input) {
          calls.push(input)
          return {
            messageId: "owner_email_test",
            delivered: ["owner@example.com", "Narutospeakingtt@gmail.com"],
            queued: [],
          }
        },
      })

      assert.deepEqual(result, { sent: true })
      assert.equal(calls.length, 1)
      assert.deepEqual(marks, ["owner-claimed", "owner-sent"])
    } finally {
      restoreEnv("CLOUDFLARE_OWNER_NOTIFICATION_EMAIL", previousOwnerEmail)
    }
  })

  it("does not send owner notification again when already claimed", async () => {
    const result = await sendOwnerBookingNotificationEmailForSession("checkout_internal_id", {
      dataStore: {
        async getPaidSession() {
          return paidSession
        },
        async claimSend() {
          throw new Error("Owner notification must not use customer claim fields.")
        },
        async markSent() {
          throw new Error("Owner notification must not use customer sent fields.")
        },
        async markFailed() {
          throw new Error("Owner notification must not use customer failed fields.")
        },
        async claimOwnerSend() {
          return false
        },
        async markOwnerSent() {
          throw new Error("Already claimed owner emails should not be marked sent.")
        },
        async markOwnerFailed() {
          throw new Error("Already claimed owner emails should not be marked failed.")
        },
      },
      async emailSender() {
        throw new Error("Already claimed owner emails should not be sent.")
      },
    })

    assert.deepEqual(result, { sent: false, skippedReason: "already-claimed" })
  })

  it("treats an already-sent owner notification as successfully finalized", async () => {
    const result = await sendOwnerBookingNotificationEmailForSession("checkout_internal_id", {
      dataStore: {
        async getPaidSession() {
          return { ...paidSession, ownerEmailStatus: "SENT" as const }
        },
        async claimSend() {
          throw new Error("Owner notification must not use customer claim fields.")
        },
        async markSent() {
          throw new Error("Owner notification must not use customer sent fields.")
        },
        async markFailed() {
          throw new Error("Owner notification must not use customer failed fields.")
        },
        async claimOwnerSend() {
          throw new Error("Sent owner notifications must not be claimed again.")
        },
        async markOwnerSent() {
          throw new Error("Sent owner notifications must not be marked again.")
        },
        async markOwnerFailed() {
          throw new Error("Sent owner notifications must not be marked failed.")
        },
      },
      async emailSender() {
        throw new Error("Sent owner notifications must not be delivered again.")
      },
    })

    assert.deepEqual(result, { sent: false, skippedReason: "already-sent" })
  })

  it("attempts owner notification even when the customer email fails", async () => {
    const previousOwnerEmail = process.env.CLOUDFLARE_OWNER_NOTIFICATION_EMAIL
    process.env.CLOUDFLARE_OWNER_NOTIFICATION_EMAIL = "owner@example.com,Narutospeakingtt@gmail.com"
    const recipients: Array<string | string[]> = []

    try {
      const result = await sendCheckoutNotificationEmailsForSession("checkout_internal_id", {
        dataStore: {
          async getPaidSession() {
            return paidSession
          },
          async claimSend() {
            return true
          },
          async markSent() {
            throw new Error("Customer email should fail before being marked sent.")
          },
          async markFailed() {},
          async claimOwnerSend() {
            return true
          },
          async markOwnerSent() {},
          async markOwnerFailed() {
            throw new Error("Owner email should not fail.")
          },
        },
        async emailSender(input) {
          recipients.push(input.to)

          if (input.to === "jane@example.com") {
            throw new Error("Customer email failed")
          }

          return {
            messageId: "owner_email_test",
            delivered: Array.isArray(input.to) ? input.to : [input.to],
            queued: [],
          }
        },
        logger: {
          error() {},
        },
      })

      assert.deepEqual(result, {
        customer: { sent: false, skippedReason: "send-failed" },
        owner: { sent: true },
      })
      assert.deepEqual(recipients, ["jane@example.com", ["owner@example.com", "Narutospeakingtt@gmail.com"]])
    } finally {
      restoreEnv("CLOUDFLARE_OWNER_NOTIFICATION_EMAIL", previousOwnerEmail)
    }
  })

  it("marks the email failed without changing payment state when delivery fails", async () => {
    const marks: string[] = []

    await assert.rejects(
      () =>
        sendCheckoutConfirmationEmailForSession("checkout_internal_id", {
          now: new Date("2026-09-15T00:06:00.000Z"),
          dataStore: {
            async getPaidSession() {
              return paidSession
            },
            async claimSend(sessionId, recipient) {
              assert.equal(sessionId, "checkout_internal_id")
              assert.equal(recipient, "jane@example.com")
              marks.push("claimed")
              return true
            },
            async markSent() {
              throw new Error("Failed email should not be marked sent.")
            },
            async markFailed(sessionId, errorMessage) {
              assert.equal(sessionId, "checkout_internal_id")
              assert.match(errorMessage, /Cloudflare unavailable/)
              marks.push("failed")
            },
          },
          async emailSender() {
            throw new Error("Cloudflare unavailable")
          },
          logger: {
            error() {},
          },
        }),
      /Cloudflare unavailable/
    )

    assert.deepEqual(marks, ["claimed", "failed"])
  })
})

function restoreEnv(name: string, value: string | undefined) {
  if (value === undefined) {
    delete process.env[name]
    return
  }

  process.env[name] = value
}
