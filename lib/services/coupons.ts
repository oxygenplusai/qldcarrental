import { CouponRedemptionStatus, Prisma } from "@prisma/client"
import type { z } from "zod"
import { ApiError } from "@/lib/api"
import { prisma } from "@/lib/prisma"
import { expireStripeCheckoutSession } from "@/lib/stripe"
import type { AdminCouponData, CouponAdminCarData } from "@/lib/types"
import { createCouponSchema } from "@/lib/validation/coupons"
import {
  calculateCouponDiscountCents,
  validateCouponEligibility,
  type PricingCouponRecord,
  type QuoteCouponLine,
} from "./pricing"

type CreateCouponInput = z.infer<typeof createCouponSchema>
type CouponTransactionClient = Prisma.TransactionClient

const transactionRetryLimit = 3

export async function getAdminCoupons(): Promise<AdminCouponData[]> {
  const coupons = await prisma.coupon.findMany({
    include: {
      excludedCars: {
        select: {
          carId: true,
        },
      },
      redemptions: {
        where: {
          status: CouponRedemptionStatus.RESERVED,
        },
        select: {
          id: true,
        },
      },
    },
    orderBy: [{ archivedAt: "asc" }, { createdAt: "desc" }],
  })

  return coupons.map((coupon) => ({
    id: coupon.id,
    code: coupon.code,
    discountType: coupon.discountType,
    percentageOffBasisPoints: coupon.percentageOffBasisPoints,
    fixedAmountCents: coupon.fixedAmountCents,
    usageLimit: coupon.usageLimit,
    remainingUses: coupon.remainingUses,
    redeemedUses: coupon.redeemedUses,
    reservedUses: coupon.redemptions.length,
    minimumRentalDays: coupon.minimumRentalDays,
    startsOn: coupon.startsOn,
    expiresOn: coupon.expiresOn,
    isActive: coupon.isActive,
    archivedAt: coupon.archivedAt?.toISOString() ?? null,
    excludedCarIds: coupon.excludedCars.map((excludedCar) => excludedCar.carId),
    createdAt: coupon.createdAt.toISOString(),
  }))
}

export async function getCouponAdminCars(): Promise<CouponAdminCarData[]> {
  return prisma.car.findMany({
    select: {
      id: true,
      name: true,
      brand: true,
      isListed: true,
    },
    orderBy: [{ brand: "asc" }, { name: "asc" }],
  })
}

export async function createCoupon(input: CreateCouponInput) {
  await assertCarsExist(input.excludedCarIds)

  try {
    return await prisma.coupon.create({
      data: {
        code: input.code,
        discountType: input.discountType,
        percentageOffBasisPoints: input.percentageOffBasisPoints,
        fixedAmountCents: input.fixedAmountCents,
        usageLimit: input.usageLimit,
        remainingUses: input.usageLimit,
        minimumRentalDays: input.minimumRentalDays,
        startsOn: input.startsOn,
        expiresOn: input.expiresOn,
        isActive: input.isActive,
        excludedCars: {
          create: input.excludedCarIds.map((carId) => ({ carId })),
        },
      },
      select: {
        id: true,
        code: true,
      },
    })
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new ApiError("A coupon with this code already exists.", 409)
    }

    throw error
  }
}

export async function updateCouponActiveStatus(id: string, isActive: boolean) {
  const coupon = await prisma.coupon.findUnique({
    where: { id },
    select: { archivedAt: true },
  })

  if (!coupon) {
    throw new ApiError("Coupon was not found.", 404)
  }

  if (coupon.archivedAt) {
    throw new ApiError("Archived coupons cannot be reactivated.", 409)
  }

  await prisma.coupon.update({
    where: { id },
    data: { isActive },
  })
}

export async function deleteOrArchiveCoupon(id: string) {
  const coupon = await prisma.coupon.findUnique({
    where: { id },
    select: {
      archivedAt: true,
      _count: {
        select: {
          redemptions: true,
          checkoutSessions: true,
        },
      },
    },
  })

  if (!coupon) {
    throw new ApiError("Coupon was not found.", 404)
  }

  if (coupon._count.redemptions === 0 && coupon._count.checkoutSessions === 0) {
    await prisma.coupon.delete({ where: { id } })
    return { archived: false }
  }

  if (!coupon.archivedAt) {
    await prisma.coupon.update({
      where: { id },
      data: {
        isActive: false,
        archivedAt: new Date(),
      },
    })
  }

  return { archived: true }
}

export async function reserveCouponForCheckout(
  tx: CouponTransactionClient,
  input: {
    coupon: QuoteCouponLine
    checkoutSessionId: string
    carId: string
    rentalDays: number
    baseRentalSubtotalCents: number
    expiresAt: Date
    now: Date
  },
) {
  const coupon = await tx.coupon.findUnique({
    where: { id: input.coupon.id },
    include: {
      excludedCars: {
        select: { carId: true },
      },
    },
  })

  if (!coupon || coupon.code !== input.coupon.code) {
    throw new ApiError("This coupon code is no longer available.", 409)
  }

  const pricingCoupon = mapCouponForPricing(coupon)
  validateCouponEligibility(pricingCoupon, {
    carId: input.carId,
    rentalDays: input.rentalDays,
    now: input.now,
  })

  const discountCents = calculateCouponDiscountCents(pricingCoupon, input.baseRentalSubtotalCents)

  if (discountCents !== input.coupon.discountCents) {
    throw new ApiError("The coupon price changed. Recalculate the booking before payment.", 409)
  }

  if (coupon.usageLimit !== null) {
    const reserved = await tx.coupon.updateMany({
      where: {
        id: coupon.id,
        isActive: true,
        archivedAt: null,
        remainingUses: { gt: 0 },
      },
      data: {
        remainingUses: { decrement: 1 },
      },
    })

    if (reserved.count !== 1) {
      throw new ApiError("This coupon has reached its usage limit.", 409)
    }
  }

  await tx.couponRedemption.create({
    data: {
      couponId: coupon.id,
      checkoutSessionId: input.checkoutSessionId,
      status: CouponRedemptionStatus.RESERVED,
      discountCents,
      expiresAt: input.expiresAt,
    },
  })
}

export async function finalizeCouponRedemption(
  tx: CouponTransactionClient,
  input: {
    checkoutSessionId: string
    outcome: "REDEEM" | "RELEASE"
    at: Date
  },
) {
  const redemption = await tx.couponRedemption.findUnique({
    where: { checkoutSessionId: input.checkoutSessionId },
    select: {
      id: true,
      couponId: true,
      status: true,
      coupon: {
        select: { usageLimit: true },
      },
    },
  })

  if (!redemption || redemption.status === CouponRedemptionStatus.REDEEMED) {
    return false
  }

  if (input.outcome === "RELEASE" && redemption.status !== CouponRedemptionStatus.RESERVED) {
    return false
  }

  const previousStatus = redemption.status

  const claimed = await tx.couponRedemption.updateMany({
    where: {
      id: redemption.id,
      status: previousStatus,
    },
    data:
      input.outcome === "REDEEM"
        ? {
            status: CouponRedemptionStatus.REDEEMED,
            redeemedAt: input.at,
            releasedAt: null,
          }
        : {
            status: CouponRedemptionStatus.RELEASED,
            releasedAt: input.at,
          },
  })

  if (claimed.count !== 1) {
    return false
  }

  if (input.outcome === "REDEEM") {
    await tx.coupon.update({
      where: { id: redemption.couponId },
      data: { redeemedUses: { increment: 1 } },
    })

    if (previousStatus === CouponRedemptionStatus.RELEASED && redemption.coupon.usageLimit !== null) {
      await tx.coupon.updateMany({
        where: {
          id: redemption.couponId,
          remainingUses: { gt: 0 },
        },
        data: { remainingUses: { decrement: 1 } },
      })
    }
  } else if (redemption.coupon.usageLimit !== null) {
    await tx.coupon.update({
      where: { id: redemption.couponId },
      data: { remainingUses: { increment: 1 } },
    })
  }

  return true
}

export async function releaseExpiredCouponReservations(now: Date) {
  const reservations = await prisma.couponRedemption.findMany({
    where: {
      status: CouponRedemptionStatus.RESERVED,
      expiresAt: { lte: now },
    },
    select: {
      checkoutSessionId: true,
      checkoutSession: {
        select: {
          status: true,
          paymentProvider: true,
          providerCheckoutId: true,
        },
      },
    },
    take: 100,
  })

  for (const reservation of reservations) {
    const session = reservation.checkoutSession

    if (session.status === "PAID") {
      await runSerializableTransaction((tx) =>
        finalizeCouponRedemption(tx, {
          checkoutSessionId: reservation.checkoutSessionId,
          outcome: "REDEEM",
          at: now,
        }),
      )
      continue
    }

    if (
      session.status === "PAYMENT_STARTED" &&
      session.paymentProvider === "STRIPE" &&
      session.providerCheckoutId
    ) {
      try {
        await expireStripeCheckoutSession(session.providerCheckoutId)
      } catch (error) {
        console.error("Unable to release expired coupon reservation because Stripe Checkout expiration failed.", {
          checkoutSessionId: reservation.checkoutSessionId,
          error: error instanceof Error ? error.message : "Unknown error",
        })
        continue
      }
    }

    await runSerializableTransaction(async (tx) => {
      const released = await finalizeCouponRedemption(tx, {
        checkoutSessionId: reservation.checkoutSessionId,
        outcome: "RELEASE",
        at: now,
      })

      if (released) {
        await tx.checkoutSession.updateMany({
          where: {
            id: reservation.checkoutSessionId,
            status: { in: ["PENDING", "PAYMENT_STARTED"] },
          },
          data: { status: "EXPIRED" },
        })
      }
    })
  }
}

export async function runSerializableTransaction<T>(operation: (tx: CouponTransactionClient) => Promise<T>) {
  let lastError: unknown

  for (let attempt = 0; attempt < transactionRetryLimit; attempt += 1) {
    try {
      return await prisma.$transaction(operation, {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      })
    } catch (error) {
      lastError = error

      if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2034") {
        throw error
      }
    }
  }

  throw lastError
}

function mapCouponForPricing(coupon: {
  id: string
  code: string
  discountType: PricingCouponRecord["discountType"]
  percentageOffBasisPoints: number | null
  fixedAmountCents: number | null
  remainingUses: number | null
  minimumRentalDays: number | null
  startsOn: string | null
  expiresOn: string | null
  isActive: boolean
  archivedAt: Date | null
  excludedCars: Array<{ carId: string }>
}): PricingCouponRecord {
  return {
    id: coupon.id,
    code: coupon.code,
    discountType: coupon.discountType,
    percentageOffBasisPoints: coupon.percentageOffBasisPoints,
    fixedAmountCents: coupon.fixedAmountCents,
    remainingUses: coupon.remainingUses,
    minimumRentalDays: coupon.minimumRentalDays,
    startsOn: coupon.startsOn,
    expiresOn: coupon.expiresOn,
    isActive: coupon.isActive,
    archivedAt: coupon.archivedAt,
    excludedCarIds: coupon.excludedCars.map((excludedCar) => excludedCar.carId),
  }
}

async function assertCarsExist(carIds: string[]) {
  if (carIds.length === 0) {
    return
  }

  const existingCars = await prisma.car.count({
    where: { id: { in: carIds } },
  })

  if (existingCars !== carIds.length) {
    throw new ApiError("One or more excluded cars no longer exist.", 400)
  }
}

function isUniqueConstraintError(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002"
}

