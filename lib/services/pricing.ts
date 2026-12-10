import { CouponDiscountType, OptionalExtraPricingType } from "@prisma/client"
import { ApiError } from "../api"
import { prisma } from "../prisma"
import {
  addDaysToDateInput,
  addMonthsToDateInput,
  dateInputToDayNumber,
  MAX_ADVANCE_BOOKING_MONTHS,
  MAX_RETURN_DATE_ADVANCE_DAYS,
  MINIMUM_RENTAL_DAYS,
  quotePricingRequestSchema,
  type QuotePricingRequest,
} from "../validation/pricing"

const currency = "AUD" as const
const centsPerDollar = 100
const excessReductionFeeCents = 11_000
export const GST_RATE_PERCENT = 10
export const DEPOSIT_RATE_PERCENT = 25
const businessTimeZone = "Australia/Brisbane"

const businessDateFormatter = new Intl.DateTimeFormat("en-AU", {
  timeZone: businessTimeZone,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
})

export interface PricingCarRecord {
  id: string
  name: string
  pricePerDay: number
  pricePerWeek: number | null
  pricePerMonth: number | null
  isListed: boolean
}

export interface PricingExtraRecord {
  id: string
  slug: string
  name: string
  description: string | null
  priceCents: number
  pricingType: OptionalExtraPricingType
  isActive: boolean
}

export interface PricingCouponRecord {
  id: string
  code: string
  discountType: CouponDiscountType
  percentageOffBasisPoints: number | null
  fixedAmountCents: number | null
  remainingUses: number | null
  minimumRentalDays: number | null
  startsOn: string | null
  expiresOn: string | null
  isActive: boolean
  archivedAt: Date | null
  excludedCarIds: string[]
}

export interface PricingDataProvider {
  getCarForPricing(carId: string): Promise<PricingCarRecord | null>
  getExtrasForPricing(extraSlugs: string[]): Promise<PricingExtraRecord[]>
  getCouponForPricing?(code: string): Promise<PricingCouponRecord | null>
}

export interface QuoteExtraLine {
  id: string
  slug: string
  name: string
  pricingType: OptionalExtraPricingType
  unitAmountCents: number
  quantity: number
  lineTotalCents: number
}

export interface QuoteCoverageLine {
  option: QuotePricingRequest["coverageOption"]
  label: string
  lineTotalCents: number
}

export interface QuoteCouponLine {
  id: string
  code: string
  discountType: CouponDiscountType
  percentageOffBasisPoints: number | null
  fixedAmountCents: number | null
  discountCents: number
}

export interface ReservationPricingQuote {
  currency: typeof currency
  carId: string
  rentalDays: number
  rateType: "DAILY" | "WEEKLY" | "MONTHLY"
  baseRateCents: number
  rentalSubtotalCents: number
  dailyRateCents: number
  baseRentalSubtotalCents: number
  discountedBaseRentalSubtotalCents: number
  coupon: QuoteCouponLine | null
  couponDiscountCents: number
  extras: QuoteExtraLine[]
  extrasTotalCents: number
  coverage: QuoteCoverageLine
  coverageTotalCents: number
  subtotalExGstCents: number
  gstRatePercent: typeof GST_RATE_PERCENT
  gstCents: number
  totalIncGstCents: number
  grandTotalCents: number
  amountDueNowCents: number
  remainingBalanceCents: number
  paymentOption: QuotePricingRequest["paymentOption"]
}

const prismaPricingDataProvider: PricingDataProvider = {
  async getCarForPricing(carId) {
    return prisma.car.findUnique({
      where: {
        id: carId,
      },
      select: {
        id: true,
        name: true,
        pricePerDay: true,
        pricePerWeek: true,
        pricePerMonth: true,
        isListed: true,
      },
    })
  },
  async getExtrasForPricing(extraSlugs) {
    if (extraSlugs.length === 0) {
      return []
    }

    return prisma.optionalExtra.findMany({
      where: {
        slug: {
          in: extraSlugs,
        },
      },
      select: {
        id: true,
        slug: true,
        name: true,
        description: true,
        priceCents: true,
        pricingType: true,
        isActive: true,
      },
    })
  },
  async getCouponForPricing(code) {
    const coupon = await prisma.coupon.findUnique({
      where: {
        code,
      },
      select: {
        id: true,
        code: true,
        discountType: true,
        percentageOffBasisPoints: true,
        fixedAmountCents: true,
        remainingUses: true,
        minimumRentalDays: true,
        startsOn: true,
        expiresOn: true,
        isActive: true,
        archivedAt: true,
        excludedCars: {
          select: {
            carId: true,
          },
        },
      },
    })

    return coupon
      ? {
          ...coupon,
          excludedCarIds: coupon.excludedCars.map((excludedCar) => excludedCar.carId),
        }
      : null
  },
}

export async function createReservationPricingQuote(rawInput: unknown) {
  return calculateReservationPricingQuote(rawInput, prismaPricingDataProvider)
}

export async function calculateReservationPricingQuote(
  rawInput: unknown,
  dataProvider: PricingDataProvider,
  options: { now?: Date } = {}
): Promise<ReservationPricingQuote> {
  const input = quotePricingRequestSchema.parse(rawInput)
  const now = options.now ?? new Date()

  validateBookingWindow(input, now)

  const car = await dataProvider.getCarForPricing(input.carId)

  if (!car || !car.isListed) {
    throw new ApiError("Choose an available car.", 404)
  }

  const rentalDays = calculateRentalDays(input.pickupDate, input.returnDate)
  const rentalRate = calculateBaseRentalRate(car, rentalDays)
  const dailyRateCents = rentalRate.effectiveDailyRateCents
  const baseRentalSubtotalCents = rentalRate.rentalSubtotalCents
  const coupon = await resolveCoupon(
    input.couponCode,
    car.id,
    rentalDays,
    baseRentalSubtotalCents,
    dataProvider,
    now,
  )
  const couponDiscountCents = coupon?.discountCents ?? 0
  const discountedBaseRentalSubtotalCents = baseRentalSubtotalCents - couponDiscountCents
  const selectedExtras = await resolveSelectedExtras(input.extras, dataProvider)
  const extraLines = selectedExtras.map((extra) => mapExtraLine(extra, rentalDays))
  const extrasTotalCents = extraLines.reduce((total, extra) => total + extra.lineTotalCents, 0)
  const coverage = getCoverageLine(input.coverageOption)
  const coverageTotalCents = coverage.lineTotalCents
  const subtotalExGstCents = discountedBaseRentalSubtotalCents + extrasTotalCents + coverageTotalCents
  const gstCents = calculateGstCents(subtotalExGstCents)
  const totalIncGstCents = subtotalExGstCents + gstCents

  if (coupon && totalIncGstCents < 1) {
    throw new ApiError("This coupon cannot be used for a zero-value checkout.", 400)
  }

  const grandTotalCents = totalIncGstCents
  const amountDueNowCents =
    input.paymentOption === "DEPOSIT_25" ? calculateDepositCents(grandTotalCents) : grandTotalCents
  const remainingBalanceCents = grandTotalCents - amountDueNowCents

  return {
    currency,
    carId: car.id,
    rentalDays,
    rateType: rentalRate.rateType,
    baseRateCents: rentalRate.baseRateCents,
    rentalSubtotalCents: rentalRate.rentalSubtotalCents,
    dailyRateCents,
    baseRentalSubtotalCents,
    discountedBaseRentalSubtotalCents,
    coupon,
    couponDiscountCents,
    extras: extraLines,
    extrasTotalCents,
    coverage,
    coverageTotalCents,
    subtotalExGstCents,
    gstRatePercent: GST_RATE_PERCENT,
    gstCents,
    totalIncGstCents,
    grandTotalCents,
    amountDueNowCents,
    remainingBalanceCents,
    paymentOption: input.paymentOption,
  }
}

async function resolveCoupon(
  code: string | undefined,
  carId: string,
  rentalDays: number,
  baseRentalSubtotalCents: number,
  dataProvider: PricingDataProvider,
  now: Date,
): Promise<QuoteCouponLine | null> {
  if (!code) {
    return null
  }

  const coupon = await dataProvider.getCouponForPricing?.(code)

  if (!coupon) {
    throw new ApiError("This coupon code is not valid.", 400)
  }

  validateCouponEligibility(coupon, { carId, rentalDays, now })

  const discountCents = calculateCouponDiscountCents(coupon, baseRentalSubtotalCents)

  return {
    id: coupon.id,
    code: coupon.code,
    discountType: coupon.discountType,
    percentageOffBasisPoints: coupon.percentageOffBasisPoints,
    fixedAmountCents: coupon.fixedAmountCents,
    discountCents,
  }
}

export function validateCouponEligibility(
  coupon: PricingCouponRecord,
  input: { carId: string; rentalDays: number; now: Date },
) {
  const today = formatBusinessDateInput(input.now)

  if (!coupon.isActive || coupon.archivedAt || coupon.remainingUses === 0) {
    throw new ApiError("This coupon code is no longer available.", 400)
  }

  if (coupon.startsOn && today < coupon.startsOn) {
    throw new ApiError(`This coupon becomes available on ${coupon.startsOn}.`, 400)
  }

  if (coupon.expiresOn && today > coupon.expiresOn) {
    throw new ApiError("This coupon code has expired.", 400)
  }

  if (coupon.minimumRentalDays && input.rentalDays < coupon.minimumRentalDays) {
    throw new ApiError(`This coupon requires a rental of at least ${coupon.minimumRentalDays} days.`, 400)
  }

  if (coupon.excludedCarIds.includes(input.carId)) {
    throw new ApiError("This coupon is not available for the selected car.", 400)
  }
}

export function calculateCouponDiscountCents(coupon: PricingCouponRecord, baseRentalSubtotalCents: number) {
  if (coupon.discountType === CouponDiscountType.PERCENTAGE) {
    if (!coupon.percentageOffBasisPoints || coupon.percentageOffBasisPoints < 1 || coupon.percentageOffBasisPoints > 10_000) {
      throw new ApiError("This coupon has an invalid discount configuration.", 500)
    }

    return Math.min(
      baseRentalSubtotalCents,
      Math.round((baseRentalSubtotalCents * coupon.percentageOffBasisPoints) / 10_000),
    )
  }

  if (!coupon.fixedAmountCents || coupon.fixedAmountCents < 1) {
    throw new ApiError("This coupon has an invalid discount configuration.", 500)
  }

  return Math.min(baseRentalSubtotalCents, coupon.fixedAmountCents)
}

export function calculateRentalDays(pickupDate: string, returnDate: string) {
  const rentalDays = dateInputToDayNumber(returnDate) - dateInputToDayNumber(pickupDate)

  if (rentalDays < MINIMUM_RENTAL_DAYS) {
    throw new ApiError(`Book for at least ${MINIMUM_RENTAL_DAYS} days.`, 400)
  }

  return rentalDays
}

export function calculateDepositCents(totalCents: number) {
  return Math.round((totalCents * DEPOSIT_RATE_PERCENT) / 100)
}

export function calculateGstCents(subtotalExGstCents: number) {
  return Math.round((subtotalExGstCents * GST_RATE_PERCENT) / 100)
}

export function calculateBaseRentalRate(car: PricingCarRecord, rentalDays: number) {
  if (rentalDays >= 30) {
    const baseRateCents = requiredRateCents(car.pricePerMonth, "Monthly")
    const rentalSubtotalCents = Math.round((baseRateCents * rentalDays) / 30)

    return {
      rateType: "MONTHLY" as const,
      baseRateCents,
      rentalSubtotalCents,
      effectiveDailyRateCents: Math.round(rentalSubtotalCents / rentalDays),
    }
  }

  if (rentalDays >= 7) {
    const baseRateCents = requiredRateCents(car.pricePerWeek, "Weekly")
    const rentalSubtotalCents = Math.round((baseRateCents * rentalDays) / 7)

    return {
      rateType: "WEEKLY" as const,
      baseRateCents,
      rentalSubtotalCents,
      effectiveDailyRateCents: Math.round(rentalSubtotalCents / rentalDays),
    }
  }

  const baseRateCents = requiredRateCents(car.pricePerDay, "Daily")
  const rentalSubtotalCents = baseRateCents * rentalDays

  return {
    rateType: "DAILY" as const,
    baseRateCents,
    rentalSubtotalCents,
    effectiveDailyRateCents: baseRateCents,
  }
}

function requiredRateCents(rateDollars: number | null, rateLabel: string) {
  if (typeof rateDollars !== "number" || !Number.isInteger(rateDollars) || rateDollars <= 0) {
    throw new ApiError(`${rateLabel} rate is not configured for this vehicle.`, 500)
  }

  return rateDollars * centsPerDollar
}

async function resolveSelectedExtras(extraSlugs: string[], dataProvider: PricingDataProvider) {
  if (extraSlugs.length === 0) {
    return []
  }

  const extras = await dataProvider.getExtrasForPricing(extraSlugs)
  const extrasBySlug = new Map(extras.map((extra) => [extra.slug, extra]))
  const orderedExtras = extraSlugs.map((extraSlug) => extrasBySlug.get(extraSlug))

  if (orderedExtras.some((extra) => !extra)) {
    throw new ApiError("One or more selected extras are not available.", 400)
  }

  const inactiveExtra = orderedExtras.find((extra) => extra && !extra.isActive)

  if (inactiveExtra) {
    throw new ApiError("One or more selected extras are not available.", 400)
  }

  return orderedExtras as PricingExtraRecord[]
}

function mapExtraLine(extra: PricingExtraRecord, rentalDays: number): QuoteExtraLine {
  const quantity = extra.pricingType === OptionalExtraPricingType.PER_DAY ? rentalDays : 1

  return {
    id: extra.id,
    slug: extra.slug,
    name: extra.name,
    pricingType: extra.pricingType,
    unitAmountCents: extra.priceCents,
    quantity,
    lineTotalCents: extra.priceCents * quantity,
  }
}

function getCoverageLine(option: QuotePricingRequest["coverageOption"]): QuoteCoverageLine {
  if (option === "EXCESS_REDUCTION") {
    return {
      option,
      label: "Excess reduced to AUD $1,000",
      lineTotalCents: excessReductionFeeCents,
    }
  }

  return {
    option,
    label: "Standard AUD $5,000 excess",
    lineTotalCents: 0,
  }
}

function validateBookingWindow(input: QuotePricingRequest, now: Date) {
  const today = formatBusinessDateInput(now)
  const maxPickupDate = addMonthsToDateInput(today, MAX_ADVANCE_BOOKING_MONTHS)
  const maxReturnDate = addDaysToDateInput(today, MAX_RETURN_DATE_ADVANCE_DAYS)

  if (input.pickupDate < today) {
    throw new ApiError("Pickup date cannot be earlier than today.", 400)
  }

  if (input.pickupDate > maxPickupDate) {
    throw new ApiError(`Advance bookings are limited to ${MAX_ADVANCE_BOOKING_MONTHS} months from today.`, 400)
  }

  if (input.returnDate > maxReturnDate) {
    throw new ApiError(`Return dates are limited to ${MAX_RETURN_DATE_ADVANCE_DAYS} days from today.`, 400)
  }
}

function formatBusinessDateInput(date: Date) {
  const parts = businessDateFormatter.formatToParts(date)
  const year = parts.find((part) => part.type === "year")?.value
  const month = parts.find((part) => part.type === "month")?.value
  const day = parts.find((part) => part.type === "day")?.value

  if (!year || !month || !day) {
    throw new ApiError("Unable to calculate booking dates.", 500)
  }

  return `${year}-${month}-${day}`
}
