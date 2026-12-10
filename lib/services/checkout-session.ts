import { randomBytes } from "node:crypto"
import { Prisma } from "@prisma/client"
import { ApiError } from "../api"
import { prisma } from "../prisma"
import { createReservationPricingQuote, type ReservationPricingQuote } from "./pricing"
import {
  releaseExpiredCouponReservations,
  reserveCouponForCheckout,
  runSerializableTransaction,
} from "./coupons"
import {
  createCheckoutSessionRequestSchema,
  type CreateCheckoutSessionRequest,
} from "../validation/checkout-session"

const checkoutSessionExpiresInMs = 30 * 60 * 1_000
const maxPublicIdCreateAttempts = 3

export interface TemporaryCheckoutSession {
  id: string
  confirmationNumber: string
  status: "PENDING"
  expiresAt: string
}

export interface TemporaryCheckoutSessionResult {
  checkoutSession: TemporaryCheckoutSession
  quote: ReservationPricingQuote
  accessToken: string
}

interface CheckoutSessionCreatePayload {
  publicId: string
  accessToken: string
  confirmationNumber: string
  input: CreateCheckoutSessionRequest
  pricingInput: ReturnType<typeof getPricingInput>
  quote: ReservationPricingQuote
  now: Date
  expiresAt: Date
}

interface CheckoutSessionWriter {
  expireOldPending(now: Date): Promise<void>
  create(payload: CheckoutSessionCreatePayload): Promise<{
    publicId: string
    confirmationNumber: string
    expiresAt: Date
  }>
}

interface CreateTemporaryCheckoutSessionDependencies {
  quoteCalculator?: (pricingInput: ReturnType<typeof getPricingInput>) => Promise<ReservationPricingQuote>
  writer?: CheckoutSessionWriter
  now?: Date
  publicIdFactory?: () => string
}

const prismaCheckoutSessionWriter: CheckoutSessionWriter = {
  async expireOldPending(now) {
    await expireOldPendingCheckoutSessions(now)
  },
  async create(payload) {
    return runSerializableTransaction(async (tx) => {
      const carSnapshot = await tx.car.findUnique({
        where: { id: payload.quote.carId },
        select: {
          name: true,
          brand: true,
          year: true,
          specification: {
            select: {
              type: true,
              mileage: true,
              engineSize: true,
              fuelType: true,
              bluetooth: true,
              cruiseControl: true,
              aux: true,
              usb: true,
              seatingCapacity: true,
              luggage: true,
              navigation: true,
              sunRoof: true,
              reverseCamera: true,
              parkingSensor: true,
            },
          },
          includes: {
            select: {
              securityAmount: true,
              deliveryCharges: true,
              freeCancellation: true,
              freeDelivery30Days: true,
              support24x7: true,
              paymentType: true,
            },
          },
        },
      })

      if (!carSnapshot) {
        throw new ApiError("Choose an available car.", 404)
      }

      const session = await tx.checkoutSession.create({
        data: {
          publicId: payload.publicId,
          accessToken: payload.accessToken,
          confirmationNumber: payload.confirmationNumber,
          carId: payload.quote.carId,
          status: "PENDING",
          currency: payload.quote.currency,
          pickupDate: payload.input.pickupDate,
          pickupTime: payload.input.pickupTime,
          returnDate: payload.input.returnDate,
          returnTime: payload.input.returnTime,
          pickupLocation: payload.input.pickupLocation,
          returnLocation: payload.input.sameReturnLocation ? payload.input.pickupLocation : payload.input.returnLocation,
          sameReturnLocation: payload.input.sameReturnLocation,
          coverageOption: payload.input.coverageOption,
          paymentOption: payload.input.paymentOption,
          rentalDays: payload.quote.rentalDays,
          dailyRateCents: payload.quote.dailyRateCents,
          baseRentalSubtotalCents: payload.quote.baseRentalSubtotalCents,
          discountedBaseRentalSubtotalCents: payload.quote.discountedBaseRentalSubtotalCents,
          couponId: payload.quote.coupon?.id,
          couponCode: payload.quote.coupon?.code,
          couponDiscountCents: payload.quote.couponDiscountCents,
          extrasTotalCents: payload.quote.extrasTotalCents,
          coverageTotalCents: payload.quote.coverageTotalCents,
          subtotalExGstCents: payload.quote.subtotalExGstCents,
          gstRatePercent: payload.quote.gstRatePercent,
          gstCents: payload.quote.gstCents,
          totalIncGstCents: payload.quote.totalIncGstCents,
          grandTotalCents: payload.quote.grandTotalCents,
          amountDueNowCents: payload.quote.amountDueNowCents,
          remainingBalanceCents: payload.quote.remainingBalanceCents,
          pricingInput: toJsonValue(payload.pricingInput),
          quoteSnapshot: toJsonValue({ ...payload.quote, car: carSnapshot }),
          customerDetails: toJsonValue(payload.input.customerDetails),
          expiresAt: payload.expiresAt,
        },
        select: {
          id: true,
          publicId: true,
          confirmationNumber: true,
          expiresAt: true,
        },
      })

      if (payload.quote.coupon) {
        await reserveCouponForCheckout(tx, {
          coupon: payload.quote.coupon,
          checkoutSessionId: session.id,
          carId: payload.quote.carId,
          rentalDays: payload.quote.rentalDays,
          baseRentalSubtotalCents: payload.quote.baseRentalSubtotalCents,
          expiresAt: payload.expiresAt,
          now: payload.now,
        })
      }

      return session
    })
  },
}

export async function createTemporaryCheckoutSession(
  rawInput: unknown,
  dependencies: CreateTemporaryCheckoutSessionDependencies = {}
): Promise<TemporaryCheckoutSessionResult> {
  const input = createCheckoutSessionRequestSchema.parse(rawInput)
  const pricingInput = getPricingInput(input)
  const quoteCalculator = dependencies.quoteCalculator ?? createReservationPricingQuote
  const writer = dependencies.writer ?? prismaCheckoutSessionWriter
  const now = dependencies.now ?? new Date()
  const expiresAt = new Date(now.getTime() + checkoutSessionExpiresInMs)

  await writer.expireOldPending(now)
  const quote = await quoteCalculator(pricingInput)

  for (let attempt = 0; attempt < maxPublicIdCreateAttempts; attempt += 1) {
    try {
      const accessToken = createCheckoutSessionAccessToken()
      const session = await writer.create({
        publicId: dependencies.publicIdFactory?.() ?? createCheckoutSessionPublicId(),
        accessToken,
        confirmationNumber: createCheckoutConfirmationNumber(now),
        input,
        pricingInput,
        quote,
        now,
        expiresAt,
      })

      return {
        checkoutSession: {
          id: session.publicId,
          confirmationNumber: session.confirmationNumber,
          status: "PENDING",
          expiresAt: session.expiresAt.toISOString(),
        },
        quote,
        accessToken,
      }
    } catch (error) {
      if (!isCheckoutSessionCreateIdConflict(error) || attempt === maxPublicIdCreateAttempts - 1) {
        throw error
      }
    }
  }

  throw new ApiError("Unable to prepare checkout right now.", 500)
}

export async function getPendingCheckoutSession(publicId: string) {
  const session = await prisma.checkoutSession.findUnique({
    where: {
      publicId,
    },
  })

  if (!session) {
    throw new ApiError("Checkout session was not found.", 404)
  }

  if (session.status !== "PENDING") {
    throw new ApiError("Checkout session is no longer available.", 409)
  }

  if (session.expiresAt.getTime() <= Date.now()) {
    const now = new Date()
    await releaseExpiredCouponReservations(now)
    await prisma.checkoutSession.updateMany({
      where: { id: session.id, status: "PENDING" },
      data: { status: "EXPIRED" },
    })

    throw new ApiError("Checkout session has expired.", 410)
  }

  return session
}

function getPricingInput(input: CreateCheckoutSessionRequest) {
  return {
    carId: input.carId,
    pickupDate: input.pickupDate,
    pickupTime: input.pickupTime,
    returnDate: input.returnDate,
    returnTime: input.returnTime,
    pickupLocation: input.pickupLocation,
    sameReturnLocation: input.sameReturnLocation,
    returnLocation: input.sameReturnLocation ? input.pickupLocation : input.returnLocation,
    extras: input.extras,
    coverageOption: input.coverageOption,
    paymentOption: input.paymentOption,
    couponCode: input.couponCode,
  }
}

async function expireOldPendingCheckoutSessions(now: Date) {
  await releaseExpiredCouponReservations(now)
  await prisma.checkoutSession.updateMany({
    where: {
      status: "PENDING",
      expiresAt: {
        lte: now,
      },
    },
    data: {
      status: "EXPIRED",
    },
  })
}

function createCheckoutSessionPublicId() {
  return `cs_${randomBytes(24).toString("base64url")}`
}

function createCheckoutSessionAccessToken() {
  return `at_${randomBytes(24).toString("base64url")}`
}

function createCheckoutConfirmationNumber(now: Date) {
  const datePart = [
    now.getUTCFullYear(),
    String(now.getUTCMonth() + 1).padStart(2, "0"),
    String(now.getUTCDate()).padStart(2, "0"),
  ].join("")

  return `QCH-${datePart}-${randomBytes(3).toString("hex").toUpperCase()}`
}

function toJsonValue(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue
}

function isCheckoutSessionCreateIdConflict(error: unknown) {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") {
    return false
  }

  const target = error.meta?.target

  if (typeof target === "string") {
    return target.includes("publicId") || target.includes("accessToken") || target.includes("confirmationNumber")
  }

  return (
    Array.isArray(target) &&
    (target.includes("publicId") || target.includes("accessToken") || target.includes("confirmationNumber"))
  )
}
