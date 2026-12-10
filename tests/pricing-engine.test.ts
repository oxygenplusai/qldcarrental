import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { CouponDiscountType, OptionalExtraPricingType } from "@prisma/client"
import { ZodError } from "zod"
import { ApiError } from "../lib/api"
import { createCouponSchema } from "../lib/validation/coupons"
import { addDaysToDateInput, addMonthsToDateInput } from "../lib/validation/pricing"
import {
  calculateDepositCents,
  calculateGstCents,
  calculateReservationPricingQuote,
  type PricingCarRecord,
  type PricingCouponRecord,
  type PricingDataProvider,
  type PricingExtraRecord,
} from "../lib/services/pricing"

const now = new Date("2026-09-15T00:00:00+10:00")

const car: PricingCarRecord = {
  id: "car_citroen_c2",
  name: "Citroen C2",
  pricePerDay: 60,
  pricePerWeek: 300,
  pricePerMonth: 1100,
  isListed: true,
}

const extras: PricingExtraRecord[] = [
  {
    id: "extra_additional_driver",
    slug: "additional-driver",
    name: "Additional driver",
    description: "Add an approved driver for the car",
    priceCents: 990,
    pricingType: OptionalExtraPricingType.PER_DAY,
    isActive: true,
  },
  {
    id: "extra_delivery_pickup",
    slug: "delivery-pickup",
    name: "Delivery / pickup service",
    description: "Final quote depends on location",
    priceCents: 9900,
    pricingType: OptionalExtraPricingType.ONE_TIME,
    isActive: true,
  },
  {
    id: "extra_one_time_test",
    slug: "one-time-test-extra",
    name: "One-time test extra",
    description: null,
    priceCents: 1900,
    pricingType: OptionalExtraPricingType.ONE_TIME,
    isActive: true,
  },
  ...["child-seat", "additional-driver-daily", "snow-pass"].map((slug) => ({
    id: `extra_${slug}`,
    slug,
    name: slug,
    description: null,
    priceCents: 1200,
    pricingType: OptionalExtraPricingType.ONE_TIME,
    isActive: false,
  })),
]

const provider: PricingDataProvider = {
  async getCarForPricing(carId) {
    return carId === car.id ? car : null
  },
  async getExtrasForPricing(extraSlugs) {
    return extras.filter((extra) => extraSlugs.includes(extra.slug))
  },
}

const basePayload = {
  carId: car.id,
  pickupDate: "2026-09-16",
  pickupTime: "09:00",
  returnDate: "2026-09-20",
  returnTime: "09:00",
  pickupLocation: "Surfers Paradise",
  sameReturnLocation: true,
  extras: ["additional-driver"],
  coverageOption: "EXCESS_REDUCTION",
  paymentOption: "DEPOSIT_25",
}

const percentageCoupon: PricingCouponRecord = {
  id: "coupon_regular20",
  code: "REGULAR20",
  discountType: CouponDiscountType.PERCENTAGE,
  percentageOffBasisPoints: 2000,
  fixedAmountCents: null,
  remainingUses: 10,
  minimumRentalDays: null,
  startsOn: "2026-09-01",
  expiresOn: "2026-09-30",
  isActive: true,
  archivedAt: null,
  excludedCarIds: [],
}

function providerWithCoupon(coupon: PricingCouponRecord | null): PricingDataProvider {
  return {
    ...provider,
    async getCouponForPricing(code) {
      return coupon?.code === code ? coupon : null
    },
  }
}

describe("reservation pricing engine", () => {
  it("calculates a normal multi-day rental with per-day and one-time extras", async () => {
    const quote = await calculateReservationPricingQuote(
      {
        ...basePayload,
        extras: ["additional-driver", "one-time-test-extra"],
      },
      provider,
      { now }
    )

    assert.equal(quote.currency, "AUD")
    assert.equal(quote.rentalDays, 4)
    assert.equal(quote.rateType, "DAILY")
    assert.equal(quote.baseRateCents, 6000)
    assert.equal(quote.rentalSubtotalCents, 24000)
    assert.equal(quote.dailyRateCents, 6000)
    assert.equal(quote.baseRentalSubtotalCents, 24000)
    assert.equal(quote.extrasTotalCents, 5860)
    assert.equal(quote.coverage.lineTotalCents, 11000)
    assert.equal(quote.coverageTotalCents, 11000)
    assert.equal(quote.subtotalExGstCents, 40860)
    assert.equal(quote.gstRatePercent, 10)
    assert.equal(quote.gstCents, 4086)
    assert.equal(quote.totalIncGstCents, 44946)
    assert.equal(quote.grandTotalCents, 44946)
  })

  it("uses the daily tier for 3 through 6 rental days", async () => {
    const rateCar: PricingCarRecord = {
      ...car,
      pricePerDay: 70,
      pricePerWeek: 300,
      pricePerMonth: 1100,
    }
    const rateProvider: PricingDataProvider = {
      async getCarForPricing(carId) {
        return carId === rateCar.id ? rateCar : null
      },
      async getExtrasForPricing() {
        return []
      },
    }

    const threeDayQuote = await calculateReservationPricingQuote(
      {
        ...basePayload,
        returnDate: "2026-09-19",
        extras: [],
        coverageOption: "STANDARD_EXCESS",
        paymentOption: "FULL",
      },
      rateProvider,
      { now }
    )
    const sixDayQuote = await calculateReservationPricingQuote(
      {
        ...basePayload,
        returnDate: "2026-09-22",
        extras: [],
        coverageOption: "STANDARD_EXCESS",
        paymentOption: "FULL",
      },
      rateProvider,
      { now }
    )

    assert.equal(threeDayQuote.rateType, "DAILY")
    assert.equal(threeDayQuote.baseRateCents, 7000)
    assert.equal(threeDayQuote.rentalSubtotalCents, 21000)
    assert.equal(sixDayQuote.rateType, "DAILY")
    assert.equal(sixDayQuote.rentalSubtotalCents, 42000)
  })

  it("rejects rentals shorter than the three-day minimum", async () => {
    await assert.rejects(
      () =>
        calculateReservationPricingQuote(
          {
            ...basePayload,
            returnDate: "2026-09-18",
            extras: [],
            coverageOption: "STANDARD_EXCESS",
            paymentOption: "FULL",
          },
          provider,
          { now }
        ),
      (error) => error instanceof ApiError && error.message === "Book for at least 3 days."
    )
  })

  it("uses the weekly tier for 7 through 29 rental days without rounding the daily rate first", async () => {
    const rateCar: PricingCarRecord = {
      ...car,
      pricePerDay: 70,
      pricePerWeek: 300,
      pricePerMonth: 1100,
    }
    const rateProvider: PricingDataProvider = {
      async getCarForPricing(carId) {
        return carId === rateCar.id ? rateCar : null
      },
      async getExtrasForPricing() {
        return []
      },
    }

    const cases = [
      ["2026-09-23", 7, 30000],
      ["2026-09-26", 10, 42857],
      ["2026-10-06", 20, 85714],
      ["2026-10-15", 29, 124286],
    ] as const

    for (const [returnDate, rentalDays, expectedSubtotalCents] of cases) {
      const quote = await calculateReservationPricingQuote(
        {
          ...basePayload,
          returnDate,
          extras: [],
          coverageOption: "STANDARD_EXCESS",
          paymentOption: "FULL",
        },
        rateProvider,
        { now }
      )

      assert.equal(quote.rentalDays, rentalDays)
      assert.equal(quote.rateType, "WEEKLY")
      assert.equal(quote.baseRateCents, 30000)
      assert.equal(quote.rentalSubtotalCents, expectedSubtotalCents)
      assert.equal(quote.baseRentalSubtotalCents, expectedSubtotalCents)
    }
  })

  it("uses the monthly tier for 30 or more rental days across the full duration", async () => {
    const rateCar: PricingCarRecord = {
      ...car,
      pricePerDay: 70,
      pricePerWeek: 300,
      pricePerMonth: 1100,
    }
    const rateProvider: PricingDataProvider = {
      async getCarForPricing(carId) {
        return carId === rateCar.id ? rateCar : null
      },
      async getExtrasForPricing() {
        return []
      },
    }

    const cases = [
      ["2026-10-16", 30, 110000],
      ["2026-10-19", 33, 121000],
      ["2026-11-15", 60, 220000],
    ] as const

    for (const [returnDate, rentalDays, expectedSubtotalCents] of cases) {
      const quote = await calculateReservationPricingQuote(
        {
          ...basePayload,
          returnDate,
          extras: [],
          coverageOption: "STANDARD_EXCESS",
          paymentOption: "FULL",
        },
        rateProvider,
        { now }
      )

      assert.equal(quote.rentalDays, rentalDays)
      assert.equal(quote.rateType, "MONTHLY")
      assert.equal(quote.baseRateCents, 110000)
      assert.equal(quote.rentalSubtotalCents, expectedSubtotalCents)
      assert.equal(quote.baseRentalSubtotalCents, expectedSubtotalCents)
    }
  })

  it("keeps GST, extras, coverage, and 25 percent deposits working after tiered rental pricing", async () => {
    const rateCar: PricingCarRecord = {
      ...car,
      pricePerDay: 70,
      pricePerWeek: 300,
      pricePerMonth: 1100,
    }
    const rateProvider: PricingDataProvider = {
      async getCarForPricing(carId) {
        return carId === rateCar.id ? rateCar : null
      },
      async getExtrasForPricing(extraSlugs) {
        return extras.filter((extra) => extraSlugs.includes(extra.slug))
      },
    }
    const quote = await calculateReservationPricingQuote(
      {
        ...basePayload,
        returnDate: "2026-09-26",
        extras: ["additional-driver", "one-time-test-extra"],
        coverageOption: "EXCESS_REDUCTION",
        paymentOption: "DEPOSIT_25",
      },
      rateProvider,
      { now }
    )

    assert.equal(quote.rateType, "WEEKLY")
    assert.equal(quote.rentalSubtotalCents, 42857)
    assert.equal(quote.extrasTotalCents, 11800)
    assert.equal(quote.coverageTotalCents, 11000)
    assert.equal(quote.subtotalExGstCents, 65657)
    assert.equal(quote.gstCents, 6566)
    assert.equal(quote.totalIncGstCents, 72223)
    assert.equal(quote.amountDueNowCents, 18056)
    assert.equal(quote.remainingBalanceCents, 54167)
  })

  it("rejects missing weekly or monthly rates instead of guessing a fallback", async () => {
    const weeklyMissingProvider: PricingDataProvider = {
      async getCarForPricing(carId) {
        return carId === car.id ? { ...car, pricePerWeek: null } : null
      },
      async getExtrasForPricing() {
        return []
      },
    }
    const monthlyMissingProvider: PricingDataProvider = {
      async getCarForPricing(carId) {
        return carId === car.id ? { ...car, pricePerMonth: null } : null
      },
      async getExtrasForPricing() {
        return []
      },
    }

    await assert.rejects(
      () =>
        calculateReservationPricingQuote(
          {
            ...basePayload,
            returnDate: "2026-09-23",
            extras: [],
          },
          weeklyMissingProvider,
          { now }
        ),
      (error: unknown) =>
        error instanceof ApiError && error.status === 500 && error.message === "Weekly rate is not configured for this vehicle."
    )

    await assert.rejects(
      () =>
        calculateReservationPricingQuote(
          {
            ...basePayload,
            returnDate: "2026-10-16",
            extras: [],
          },
          monthlyMissingProvider,
          { now }
        ),
      (error: unknown) =>
        error instanceof ApiError && error.status === 500 && error.message === "Monthly rate is not configured for this vehicle."
    )
  })

  it("calculates per-day extra quantity from rental days", async () => {
    const quote = await calculateReservationPricingQuote(basePayload, provider, { now })
    const line = quote.extras.find((extra) => extra.slug === "additional-driver")

    assert.ok(line)
    assert.equal(line.pricingType, OptionalExtraPricingType.PER_DAY)
    assert.equal(line.quantity, 4)
    assert.equal(line.unitAmountCents, 990)
    assert.equal(line.lineTotalCents, 3960)
  })

  it("calculates one-time extra quantity once", async () => {
    const quote = await calculateReservationPricingQuote(
      {
        ...basePayload,
        extras: ["one-time-test-extra"],
      },
      provider,
      { now }
    )
    const line = quote.extras.find((extra) => extra.slug === "one-time-test-extra")

    assert.ok(line)
    assert.equal(line.pricingType, OptionalExtraPricingType.ONE_TIME)
    assert.equal(line.quantity, 1)
    assert.equal(line.unitAmountCents, 1900)
    assert.equal(line.lineTotalCents, 1900)
  })

  it("prices delivery and pickup service at AUD 99 per booking", async () => {
    const quote = await calculateReservationPricingQuote(
      {
        ...basePayload,
        extras: ["delivery-pickup"],
      },
      provider,
      { now }
    )
    const line = quote.extras.find((extra) => extra.slug === "delivery-pickup")

    assert.ok(line)
    assert.equal(line.pricingType, OptionalExtraPricingType.ONE_TIME)
    assert.equal(line.unitAmountCents, 9900)
    assert.equal(line.quantity, 1)
    assert.equal(line.lineTotalCents, 9900)
  })

  it("rejects the removed refuelling extra", async () => {
    await assert.rejects(
      () =>
        calculateReservationPricingQuote(
          {
            ...basePayload,
            extras: ["refuelling-recharging"],
          },
          provider,
          { now }
        ),
      ZodError
    )
  })

  it("calculates full payment as the full grand total", async () => {
    const quote = await calculateReservationPricingQuote(
      {
        ...basePayload,
        paymentOption: "FULL",
      },
      provider,
      { now }
    )

    assert.equal(quote.amountDueNowCents, quote.grandTotalCents)
    assert.equal(quote.remainingBalanceCents, 0)
  })

  it("calculates a 25 percent deposit and remaining balance on the server", async () => {
    const quote = await calculateReservationPricingQuote(basePayload, provider, { now })

    assert.equal(quote.amountDueNowCents, 10714)
    assert.equal(quote.remainingBalanceCents, 32142)
  })

  it("rounds 25 percent deposits with integer cents only", () => {
    assert.equal(calculateDepositCents(9999), 2500)
    assert.equal(calculateDepositCents(10001), 2500)
    assert.equal(calculateDepositCents(33333), 8333)
    assert.equal(calculateDepositCents(40700), 10175)
  })

  it("adds 10 percent GST to a 300 AUD subtotal", async () => {
    const quote = await calculateReservationPricingQuote(
      {
        ...basePayload,
        returnDate: "2026-09-21",
        extras: [],
        coverageOption: "STANDARD_EXCESS",
        paymentOption: "FULL",
      },
      provider,
      { now }
    )

    assert.equal(quote.subtotalExGstCents, 30000)
    assert.equal(quote.gstCents, 3000)
    assert.equal(quote.totalIncGstCents, 33000)
    assert.equal(quote.amountDueNowCents, 33000)
    assert.equal(quote.remainingBalanceCents, 0)
  })

  it("uses the updated standard excess in new pricing quotes", async () => {
    const quote = await calculateReservationPricingQuote(
      {
        ...basePayload,
        extras: [],
        coverageOption: "STANDARD_EXCESS",
        paymentOption: "FULL",
      },
      provider,
      { now }
    )

    assert.equal(quote.coverage.label, "Standard AUD $5,000 excess")
  })

  it("adds GST after rental and extras are subtotaled", async () => {
    const genericOneTimeExtra: PricingExtraRecord = {
      id: "extra_generic_one_time",
      slug: "generic-one-time-extra",
      name: "Generic one-time extra",
      description: null,
      priceCents: 5000,
      pricingType: OptionalExtraPricingType.ONE_TIME,
      isActive: true,
    }
    const childSeatProvider: PricingDataProvider = {
      async getCarForPricing(carId) {
        return carId === car.id ? car : null
      },
      async getExtrasForPricing(extraSlugs) {
        return extraSlugs.includes(genericOneTimeExtra.slug) ? [genericOneTimeExtra] : []
      },
    }
    const quote = await calculateReservationPricingQuote(
      {
        ...basePayload,
        returnDate: "2026-09-21",
        extras: ["generic-one-time-extra"],
        coverageOption: "STANDARD_EXCESS",
        paymentOption: "FULL",
      },
      childSeatProvider,
      { now }
    )

    assert.equal(quote.subtotalExGstCents, 35000)
    assert.equal(quote.gstCents, 3500)
    assert.equal(quote.totalIncGstCents, 38500)
  })

  it("calculates the documented 370 AUD subtotal and 407 AUD GST-inclusive deposit example", async () => {
    const coverageExampleExtra: PricingExtraRecord = {
      id: "extra_example",
      slug: "example-extra",
      name: "Example extra",
      description: null,
      priceCents: 2000,
      pricingType: OptionalExtraPricingType.ONE_TIME,
      isActive: true,
    }
    const exampleProvider: PricingDataProvider = {
      async getCarForPricing(carId) {
        return carId === car.id ? car : null
      },
      async getExtrasForPricing(extraSlugs) {
        return extraSlugs.includes(coverageExampleExtra.slug) ? [coverageExampleExtra] : []
      },
    }
    const quote = await calculateReservationPricingQuote(
      {
        ...basePayload,
        extras: ["example-extra"],
        coverageOption: "EXCESS_REDUCTION",
        paymentOption: "DEPOSIT_25",
      },
      exampleProvider,
      { now }
    )

    assert.equal(quote.subtotalExGstCents, 37000)
    assert.equal(quote.gstCents, 3700)
    assert.equal(quote.totalIncGstCents, 40700)
    assert.equal(quote.amountDueNowCents, 10175)
    assert.equal(quote.remainingBalanceCents, 30525)
  })

  it("rounds GST with integer cents", () => {
    assert.equal(calculateGstCents(33333), 3333)
    assert.equal(calculateGstCents(33335), 3334)
  })

  it("rejects an invalid date range", async () => {
    await assert.rejects(
      () =>
        calculateReservationPricingQuote(
          {
            ...basePayload,
            returnDate: "2026-09-16",
          },
          provider,
          { now }
        ),
      ZodError
    )
  })

  it("rejects missing and malformed dates", async () => {
    await assert.rejects(
      () =>
        calculateReservationPricingQuote(
          {
            ...basePayload,
            pickupDate: "",
          },
          provider,
          { now }
        ),
      ZodError
    )

    await assert.rejects(
      () =>
        calculateReservationPricingQuote(
          {
            ...basePayload,
            returnDate: "2026-99-99",
          },
          provider,
          { now }
        ),
      ZodError
    )
  })

  it("rejects pickup dates in the past", async () => {
    await assert.rejects(
      () =>
        calculateReservationPricingQuote(
          {
            ...basePayload,
            pickupDate: "2026-09-14",
            returnDate: "2026-09-16",
          },
          provider,
          { now }
        ),
      ApiError
    )
  })

  it("allows return dates through 182 days ahead", async () => {
    const quote = await calculateReservationPricingQuote(
      {
        ...basePayload,
        pickupDate: "2026-09-15",
        returnDate: "2027-03-16",
      },
      provider,
      { now }
    )

    assert.equal(addDaysToDateInput("2026-09-15", 182), "2027-03-16")
    assert.equal(quote.rentalDays, 182)
  })

  it("rejects return dates more than 182 days ahead", async () => {
    await assert.rejects(
      () =>
        calculateReservationPricingQuote(
          {
            ...basePayload,
            pickupDate: "2026-09-15",
            returnDate: "2027-03-17",
          },
          provider,
          { now }
        ),
      ApiError
    )
  })

  it("allows the latest pickup date that can still meet the minimum rental before the cutoff", async () => {
    const quote = await calculateReservationPricingQuote(
      {
        ...basePayload,
        pickupDate: "2027-03-13",
        returnDate: "2027-03-16",
      },
      provider,
      { now }
    )

    assert.equal(quote.rentalDays, 3)
  })

  it("clamps six-month booking limits to the last day of shorter months", () => {
    assert.equal(addMonthsToDateInput("2026-10-31", 6), "2027-04-30")
    assert.equal(addMonthsToDateInput("2026-08-31", 6), "2027-02-28")
  })

  it("rejects invalid pickup and return locations", async () => {
    await assert.rejects(
      () =>
        calculateReservationPricingQuote(
          {
            ...basePayload,
            pickupLocation: "Fake Airport",
          },
          provider,
          { now }
        ),
      ZodError
    )

    await assert.rejects(
      () =>
        calculateReservationPricingQuote(
          {
            ...basePayload,
            sameReturnLocation: false,
            returnLocation: "Fake Dropoff",
          },
          provider,
          { now }
        ),
      ZodError
    )
  })

  it("rejects duplicate extras", async () => {
    await assert.rejects(
      () =>
        calculateReservationPricingQuote(
          {
            ...basePayload,
            extras: ["additional-driver", "additional-driver"],
          },
          provider,
          { now }
        ),
      ZodError
    )
  })

  it("rejects inactive extras", async () => {
    for (const slug of ["child-seat", "additional-driver-daily", "snow-pass"]) {
      await assert.rejects(
        () =>
          calculateReservationPricingQuote(
            {
              ...basePayload,
              extras: [slug],
            },
            provider,
            { now }
          ),
        ApiError
      )
    }
  })

  it("rejects unknown extras", async () => {
    await assert.rejects(
      () =>
        calculateReservationPricingQuote(
          {
            ...basePayload,
            extras: ["unknown-extra"],
          },
          provider,
          { now }
        ),
      ApiError
    )
  })

  it("rejects delisted cars before pricing", async () => {
    const delistedProvider: PricingDataProvider = {
      async getCarForPricing(carId) {
        return carId === car.id ? { ...car, isListed: false } : null
      },
      async getExtrasForPricing(extraSlugs) {
        return extras.filter((extra) => extraSlugs.includes(extra.slug))
      },
    }

    await assert.rejects(
      () => calculateReservationPricingQuote(basePayload, delistedProvider, { now }),
      (error: unknown) => error instanceof ApiError && error.status === 404
    )
  })

  it("ignores manipulated frontend totals and recalculates from authoritative records", async () => {
    const cleanQuote = await calculateReservationPricingQuote(basePayload, provider, { now })
    const manipulatedQuote = await calculateReservationPricingQuote(
      {
        ...basePayload,
        dailyRateCents: 1,
        rentalDays: 1,
        extrasTotalCents: 1,
        grandTotalCents: 1,
        amountDueNowCents: 1,
        remainingBalanceCents: 0,
      },
      provider,
      { now }
    )

    assert.deepEqual(manipulatedQuote, cleanQuote)
  })

  it("ignores request-level money and duration tampering fields", async () => {
    const cleanQuote = await calculateReservationPricingQuote(basePayload, provider, { now })
    const tamperingCases = [
      { price: 1 },
      { price: 0 },
      { price: -100 },
      { depositPercent: 1 },
      { depositPercent: 100 },
      { currency: "USD" },
      { dailyPrice: 1 },
      { dailyRate: 1 },
      { dailyRateCents: 1 },
      { pricePerDay: 1 },
      { pricePerWeek: 1 },
      { pricePerMonth: 1 },
      { rateType: "MONTHLY" },
      { baseRateCents: 1 },
      { rentalSubtotalCents: 1 },
      { totalRentalPrice: 1 },
      { baseRentalSubtotalCents: 1 },
      { coveragePrice: 1 },
      { coverageTotalCents: 1 },
      { subtotalExGstCents: 1 },
      { gstRatePercent: 0 },
      { gstRatePercent: 5 },
      { gstCents: 0 },
      { gstCents: 1 },
      { totalIncGstCents: 1 },
      { deliveryFee: 1 },
      { discount: 99_999 },
      { extraPrices: { "additional-driver": 1, "refuelling-recharging": -100 } },
      { extrasTotalCents: 1 },
      { grandTotalCents: 1 },
      { total: 1 },
      { amountDueNowCents: 1 },
      { depositAmount: 1 },
      { remainingBalanceCents: 0 },
      { rentalDays: 1 },
      { duration: 1 },
    ]

    for (const tamperingFields of tamperingCases) {
      const quote = await calculateReservationPricingQuote(
        {
          ...basePayload,
          ...tamperingFields,
        },
        provider,
        { now }
      )

      assert.deepEqual(quote, cleanQuote)
    }
  })

  it("applies a percentage coupon only to the base rental before GST and deposit", async () => {
    const quote = await calculateReservationPricingQuote(
      { ...basePayload, couponCode: "regular20" },
      providerWithCoupon(percentageCoupon),
      { now }
    )

    assert.equal(quote.baseRentalSubtotalCents, 24000)
    assert.equal(quote.coupon?.code, "REGULAR20")
    assert.equal(quote.couponDiscountCents, 4800)
    assert.equal(quote.discountedBaseRentalSubtotalCents, 19200)
    assert.equal(quote.extrasTotalCents, 3960)
    assert.equal(quote.coverageTotalCents, 11000)
    assert.equal(quote.subtotalExGstCents, 34160)
    assert.equal(quote.gstCents, 3416)
    assert.equal(quote.totalIncGstCents, 37576)
    assert.equal(quote.amountDueNowCents, 9394)
    assert.equal(quote.remainingBalanceCents, 28182)
  })

  it("applies and caps a fixed coupon without discounting extras or coverage", async () => {
    const fixedCoupon: PricingCouponRecord = {
      ...percentageCoupon,
      id: "coupon_fixed",
      code: "SAVE500",
      discountType: CouponDiscountType.FIXED_AMOUNT,
      percentageOffBasisPoints: null,
      fixedAmountCents: 5000,
    }
    const quote = await calculateReservationPricingQuote(
      {
        ...basePayload,
        couponCode: "SAVE500",
        extras: [],
        coverageOption: "STANDARD_EXCESS",
        paymentOption: "FULL",
      },
      providerWithCoupon(fixedCoupon),
      { now }
    )

    assert.equal(quote.couponDiscountCents, 5000)
    assert.equal(quote.discountedBaseRentalSubtotalCents, 19000)
    assert.equal(quote.subtotalExGstCents, 19000)
    assert.equal(quote.totalIncGstCents, 20900)
  })

  it("rejects a coupon that would create an unsupported zero-value checkout", async () => {
    const freeCoupon: PricingCouponRecord = {
      ...percentageCoupon,
      id: "coupon_free",
      code: "FREEBOOKING",
      discountType: CouponDiscountType.FIXED_AMOUNT,
      percentageOffBasisPoints: null,
      fixedAmountCents: 50000,
    }

    await assert.rejects(
      () =>
        calculateReservationPricingQuote(
          {
            ...basePayload,
            couponCode: freeCoupon.code,
            extras: [],
            coverageOption: "STANDARD_EXCESS",
            paymentOption: "FULL",
          },
          providerWithCoupon(freeCoupon),
          { now }
        ),
      (error: unknown) => error instanceof ApiError && error.message.includes("zero-value checkout")
    )
  })

  it("rounds percentage coupon cents deterministically", async () => {
    const roundingCar = { ...car, pricePerWeek: 300 }
    const roundingCoupon = { ...percentageCoupon, percentageOffBasisPoints: 1500 }
    const roundingProvider: PricingDataProvider = {
      async getCarForPricing() {
        return roundingCar
      },
      async getExtrasForPricing() {
        return []
      },
      async getCouponForPricing() {
        return roundingCoupon
      },
    }
    const quote = await calculateReservationPricingQuote(
      {
        ...basePayload,
        returnDate: "2026-09-26",
        extras: [],
        coverageOption: "STANDARD_EXCESS",
        paymentOption: "FULL",
        couponCode: roundingCoupon.code,
      },
      roundingProvider,
      { now }
    )

    assert.equal(quote.baseRentalSubtotalCents, 42857)
    assert.equal(quote.couponDiscountCents, 6429)
  })

  it("rejects unavailable, date-limited, short-rental, and excluded-car coupons", async () => {
    const invalidCoupons: PricingCouponRecord[] = [
      { ...percentageCoupon, remainingUses: 0 },
      { ...percentageCoupon, isActive: false },
      { ...percentageCoupon, startsOn: "2026-09-16" },
      { ...percentageCoupon, expiresOn: "2026-09-14" },
      { ...percentageCoupon, minimumRentalDays: 5 },
      { ...percentageCoupon, excludedCarIds: [car.id] },
    ]

    for (const coupon of invalidCoupons) {
      await assert.rejects(
        () =>
          calculateReservationPricingQuote(
            { ...basePayload, couponCode: coupon.code },
            providerWithCoupon(coupon),
            { now }
          ),
        ApiError
      )
    }

    await assert.rejects(
      () =>
        calculateReservationPricingQuote(
          { ...basePayload, couponCode: "UNKNOWN" },
          providerWithCoupon(null),
          { now }
        ),
      ApiError
    )
  })

  it("ignores fake coupon amounts and totals submitted by the browser", async () => {
    const cleanQuote = await calculateReservationPricingQuote(
      { ...basePayload, couponCode: percentageCoupon.code },
      providerWithCoupon(percentageCoupon),
      { now }
    )
    const tamperedQuote = await calculateReservationPricingQuote(
      {
        ...basePayload,
        couponCode: percentageCoupon.code,
        couponDiscountCents: 999999,
        discountedBaseRentalSubtotalCents: 1,
        subtotalExGstCents: 1,
        gstCents: 0,
        grandTotalCents: 1,
      },
      providerWithCoupon(percentageCoupon),
      { now }
    )

    assert.deepEqual(tamperedQuote, cleanQuote)
  })
})

describe("coupon admin validation", () => {
  const validCoupon = {
    code: " regular20 ",
    discountType: "PERCENTAGE",
    discountValue: 20,
    usageLimit: 100,
    minimumRentalDays: 30,
    startsOn: "2026-11-01",
    expiresOn: "2026-12-31",
    isActive: true,
    excludedCarIds: ["cm12345678901234567890123"],
  }

  it("normalizes codes and stores discounts in basis points or cents", () => {
    const percentage = createCouponSchema.parse(validCoupon)
    const fixed = createCouponSchema.parse({
      ...validCoupon,
      code: "SAVE50",
      discountType: "FIXED_AMOUNT",
      discountValue: 50.25,
      usageLimit: null,
      minimumRentalDays: null,
    })

    assert.equal(percentage.code, "REGULAR20")
    assert.equal(percentage.percentageOffBasisPoints, 2000)
    assert.equal(fixed.fixedAmountCents, 5025)
  })

  it("rejects invalid percentages, dates, and duplicate car exclusions", () => {
    assert.equal(createCouponSchema.safeParse({ ...validCoupon, discountValue: 100.01 }).success, false)
    assert.equal(
      createCouponSchema.safeParse({ ...validCoupon, startsOn: "2026-12-31", expiresOn: "2026-11-01" }).success,
      false,
    )
    assert.equal(
      createCouponSchema.safeParse({
        ...validCoupon,
        excludedCarIds: [validCoupon.excludedCarIds[0], validCoupon.excludedCarIds[0]],
      }).success,
      false,
    )
  })
})
