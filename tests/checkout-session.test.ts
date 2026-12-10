import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { CouponRedemptionStatus, OptionalExtraPricingType, Prisma } from "@prisma/client"
import { ZodError } from "zod"
import { createTemporaryCheckoutSession } from "../lib/services/checkout-session"
import { finalizeCouponRedemption } from "../lib/services/coupons"
import type { ReservationPricingQuote } from "../lib/services/pricing"

const now = new Date("2026-09-15T10:00:00+10:00")

const quote: ReservationPricingQuote = {
  currency: "AUD",
  carId: "car_citroen_c2",
  rentalDays: 3,
  rateType: "DAILY",
  baseRateCents: 6000,
  rentalSubtotalCents: 18000,
  dailyRateCents: 6000,
  baseRentalSubtotalCents: 18000,
  discountedBaseRentalSubtotalCents: 18000,
  coupon: null,
  couponDiscountCents: 0,
  extras: [
    {
      id: "extra_additional_driver",
      slug: "additional-driver",
      name: "Additional driver",
      pricingType: OptionalExtraPricingType.PER_DAY,
      unitAmountCents: 990,
      quantity: 3,
      lineTotalCents: 2970,
    },
  ],
  extrasTotalCents: 2970,
  coverage: {
    option: "STANDARD_EXCESS",
    label: "Standard AUD $5,000 excess",
    lineTotalCents: 0,
  },
  coverageTotalCents: 0,
  subtotalExGstCents: 20970,
  gstRatePercent: 10,
  gstCents: 2097,
  totalIncGstCents: 23067,
  grandTotalCents: 23067,
  amountDueNowCents: 5767,
  remainingBalanceCents: 17300,
  paymentOption: "DEPOSIT_25",
}

const basePayload = {
  carId: "car_citroen_c2",
  pickupDate: "2026-09-16",
  pickupTime: "09:00",
  returnDate: "2026-09-19",
  returnTime: "09:00",
  pickupLocation: "Surfers Paradise",
  sameReturnLocation: true,
  extras: ["additional-driver"],
  coverageOption: "STANDARD_EXCESS",
  paymentOption: "DEPOSIT_25",
  customerDetails: {
    fullName: "Jane Driver",
    email: "jane@example.com",
    phone: "+61400111222",
    countryOfOrigin: "AU",
    city: "Gold Coast",
    addressLine: "1 Test Street",
    comments: "Please call before arrival.",
  },
  acceptedTerms: true,
}

describe("temporary checkout sessions", () => {
  it("creates a pending checkout session from the authoritative quote", async () => {
    const writes: Array<{
      pricingInput: unknown
      quote: ReservationPricingQuote
      expiresAt: Date
      accessToken: string
    }> = []

    const result = await createTemporaryCheckoutSession(basePayload, {
      now,
      publicIdFactory: () => "cs_test_public_id",
      async quoteCalculator(pricingInput) {
        assert.deepEqual(pricingInput, {
          carId: "car_citroen_c2",
          pickupDate: "2026-09-16",
          pickupTime: "09:00",
          returnDate: "2026-09-19",
          returnTime: "09:00",
          pickupLocation: "Surfers Paradise",
          sameReturnLocation: true,
          returnLocation: "Surfers Paradise",
          extras: ["additional-driver"],
          coverageOption: "STANDARD_EXCESS",
          paymentOption: "DEPOSIT_25",
          couponCode: undefined,
        })

        return quote
      },
      writer: {
        async expireOldPending(expiryDate) {
          assert.equal(expiryDate, now)
        },
        async create(payload) {
          writes.push({
            pricingInput: payload.pricingInput,
            quote: payload.quote,
            expiresAt: payload.expiresAt,
            accessToken: payload.accessToken,
          })

          return {
            publicId: payload.publicId,
            confirmationNumber: payload.confirmationNumber,
            expiresAt: payload.expiresAt,
          }
        },
      },
    })

    assert.equal(result.checkoutSession.id, "cs_test_public_id")
    assert.match(result.checkoutSession.confirmationNumber, /^QCH-20260915-[A-F0-9]{6}$/)
    assert.equal(result.checkoutSession.status, "PENDING")
    assert.equal(result.checkoutSession.expiresAt, "2026-09-15T00:30:00.000Z")
    assert.equal("accessToken" in result.checkoutSession, false)
    assert.match(result.accessToken, /^at_[A-Za-z0-9_-]+$/)
    assert.equal(result.accessToken, writes[0]?.accessToken)
    assert.deepEqual(result.quote, quote)
    assert.equal(writes.length, 1)
    assert.match(writes[0]?.accessToken ?? "", /^at_[A-Za-z0-9_-]+$/)
    assert.equal(writes[0]?.quote.subtotalExGstCents, 20970)
    assert.equal(writes[0]?.quote.gstCents, 2097)
    assert.equal(writes[0]?.quote.grandTotalCents, 23067)
    assert.equal(writes[0]?.quote.amountDueNowCents, 5767)
  })

  it("requires accepted terms before creating a checkout session", async () => {
    await assert.rejects(
      () =>
        createTemporaryCheckoutSession(
          {
            ...basePayload,
            acceptedTerms: false,
          },
          {
            now,
            async quoteCalculator() {
              return quote
            },
            writer: {
              async expireOldPending() {},
              async create() {
                throw new Error("Writer should not be called.")
              },
            },
          }
        ),
      ZodError
    )
  })

  it("does not pass manipulated frontend totals into the quote calculator", async () => {
    await createTemporaryCheckoutSession(
      {
          ...basePayload,
          price: 1,
          currency: "USD",
          depositPercent: 1,
          fakeExtraPrices: {
            "additional-driver": 1,
          },
          dailyRateCents: 1,
          rentalDays: 1,
          extrasTotalCents: 1,
          subtotalExGstCents: 1,
          gstRatePercent: 0,
          gstCents: 0,
          totalIncGstCents: 1,
          grandTotalCents: 1,
          amountDueNowCents: 1,
          remainingBalanceCents: 0,
        },
      {
        now,
        publicIdFactory: () => "cs_total_tamper_test",
        async quoteCalculator(pricingInput) {
          assert.equal("dailyRateCents" in pricingInput, false)
          assert.equal("rentalDays" in pricingInput, false)
          assert.equal("extrasTotalCents" in pricingInput, false)
          assert.equal("subtotalExGstCents" in pricingInput, false)
          assert.equal("gstRatePercent" in pricingInput, false)
          assert.equal("gstCents" in pricingInput, false)
          assert.equal("totalIncGstCents" in pricingInput, false)
          assert.equal("grandTotalCents" in pricingInput, false)
          assert.equal("amountDueNowCents" in pricingInput, false)
          assert.equal("currency" in pricingInput, false)
          assert.equal("depositPercent" in pricingInput, false)
          assert.equal("fakeExtraPrices" in pricingInput, false)

          return quote
        },
        writer: {
          async expireOldPending() {},
          async create(payload) {
            return {
              publicId: payload.publicId,
              confirmationNumber: payload.confirmationNumber,
              expiresAt: payload.expiresAt,
            }
          },
        },
      }
    )
  })

  it("rejects malformed and oversized customer-controlled fields", async () => {
    const invalidPayloads = [
      {
        ...basePayload,
        customerDetails: {
          ...basePayload.customerDetails,
          email: "not-an-email",
        },
      },
      {
        ...basePayload,
        customerDetails: {
          ...basePayload.customerDetails,
          fullName: "A".repeat(121),
        },
      },
      {
        ...basePayload,
        customerDetails: {
          ...basePayload.customerDetails,
          phone: { number: "+61400111222" },
        },
      },
      {
        ...basePayload,
        customerDetails: {
          ...basePayload.customerDetails,
          countryOfOrigin: "QQ",
        },
      },
      {
        ...basePayload,
        customerDetails: {
          ...basePayload.customerDetails,
          comments: "A".repeat(1_001),
        },
      },
    ]

    for (const payload of invalidPayloads) {
      await assert.rejects(
        () =>
          createTemporaryCheckoutSession(payload, {
            now,
            async quoteCalculator() {
              throw new Error("Invalid customer input should not reach pricing.")
            },
            writer: {
              async expireOldPending() {},
              async create() {
                throw new Error("Invalid customer input should not be stored.")
              },
            },
          }),
        ZodError
      )
    }
  })

  it("sanitizes customer text before it is stored in the checkout session", async () => {
    let storedCustomerDetails: unknown = null

    await createTemporaryCheckoutSession(
      {
        ...basePayload,
        customerDetails: {
          ...basePayload.customerDetails,
          fullName: "  <b>Jane</b>   Driver  ",
          city: "<img src=x onerror=alert(1)>Gold Coast",
          addressLine: "1 Test Street<script>alert(1)</script>",
          comments: " Please call.\n<script>alert(1)</script>\n\n\nThanks ",
          unexpectedAdminField: "should be stripped",
        },
      },
      {
        now,
        publicIdFactory: () => "cs_sanitized_customer_test",
        async quoteCalculator() {
          return quote
        },
        writer: {
          async expireOldPending() {},
          async create(payload) {
            storedCustomerDetails = payload.input.customerDetails

            return {
              publicId: payload.publicId,
              confirmationNumber: payload.confirmationNumber,
              expiresAt: payload.expiresAt,
            }
          },
        },
      }
    )

    assert.deepEqual(storedCustomerDetails, {
      fullName: "Jane Driver",
      email: "jane@example.com",
      phone: "+61400111222",
      countryOfOrigin: "AU",
      city: "Gold Coast",
      addressLine: "1 Test Streetalert(1)",
      comments: "Please call.\n\nThanks",
    })
  })

  it("releases expired coupon reservations before recalculating and reserving a new checkout", async () => {
    const events: string[] = []

    await createTemporaryCheckoutSession(basePayload, {
      now,
      publicIdFactory: () => "cs_cleanup_order_test",
      async quoteCalculator() {
        events.push("quote")
        return quote
      },
      writer: {
        async expireOldPending() {
          events.push("cleanup")
        },
        async create(payload) {
          events.push("create")
          return {
            publicId: payload.publicId,
            confirmationNumber: payload.confirmationNumber,
            expiresAt: payload.expiresAt,
          }
        },
      },
    })

    assert.deepEqual(events, ["cleanup", "quote", "create"])
  })
})

function createCouponTransactionFixture(
  initialStatus: CouponRedemptionStatus,
  usageLimit: number | null = 5,
) {
  let status = initialStatus
  let remainingUses = usageLimit
  let redeemedUses = 0
  const transaction = {
    couponRedemption: {
      async findUnique() {
        return {
          id: "redemption_1",
          couponId: "coupon_1",
          status,
          coupon: { usageLimit },
        }
      },
      async updateMany(input: {
        where: { status: CouponRedemptionStatus }
        data: { status: CouponRedemptionStatus }
      }) {
        if (status !== input.where.status) return { count: 0 }
        status = input.data.status
        return { count: 1 }
      },
    },
    coupon: {
      async update(input: { data: { redeemedUses?: { increment: number }; remainingUses?: { increment: number } } }) {
        redeemedUses += input.data.redeemedUses?.increment ?? 0
        if (remainingUses !== null) remainingUses += input.data.remainingUses?.increment ?? 0
      },
      async updateMany(input: { data: { remainingUses: { decrement: number } } }) {
        if (remainingUses === null || remainingUses < 1) return { count: 0 }
        remainingUses -= input.data.remainingUses.decrement
        return { count: 1 }
      },
    },
  } as unknown as Prisma.TransactionClient

  return { transaction, state: () => ({ status, remainingUses, redeemedUses }) }
}

describe("coupon reservation lifecycle", () => {
  it("redeems a reserved coupon exactly once", async () => {
    const fixture = createCouponTransactionFixture(CouponRedemptionStatus.RESERVED)
    const input = {
      checkoutSessionId: "checkout_1",
      outcome: "REDEEM" as const,
      at: new Date("2026-11-14T00:00:00.000Z"),
    }

    assert.equal(await finalizeCouponRedemption(fixture.transaction, input), true)
    assert.deepEqual(fixture.state(), {
      status: CouponRedemptionStatus.REDEEMED,
      remainingUses: 5,
      redeemedUses: 1,
    })
    assert.equal(await finalizeCouponRedemption(fixture.transaction, input), false)
  })

  it("releases inventory and reconciles a late successful payment", async () => {
    const fixture = createCouponTransactionFixture(CouponRedemptionStatus.RESERVED, 4)
    const at = new Date("2026-11-14T00:00:00.000Z")

    assert.equal(
      await finalizeCouponRedemption(fixture.transaction, {
        checkoutSessionId: "checkout_1",
        outcome: "RELEASE",
        at,
      }),
      true,
    )
    assert.equal(fixture.state().remainingUses, 5)
    assert.equal(
      await finalizeCouponRedemption(fixture.transaction, {
        checkoutSessionId: "checkout_1",
        outcome: "REDEEM",
        at,
      }),
      true,
    )
    assert.deepEqual(fixture.state(), {
      status: CouponRedemptionStatus.REDEEMED,
      remainingUses: 4,
      redeemedUses: 1,
    })
  })
})
