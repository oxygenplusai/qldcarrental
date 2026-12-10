import { z } from "zod"
import { MAX_RETURN_DATE_ADVANCE_DAYS, MINIMUM_RENTAL_DAYS } from "../reservation-constants"

const couponCodePattern = /^[A-Z0-9][A-Z0-9_-]{2,31}$/
const dateInputPattern = /^\d{4}-\d{2}-\d{2}$/

export const couponCodeSchema = z
  .string()
  .trim()
  .transform((value) => value.toUpperCase())
  .pipe(
    z
      .string()
      .min(3, "Coupon code must contain at least 3 characters.")
      .max(32, "Coupon code cannot exceed 32 characters.")
      .regex(couponCodePattern, "Use only letters, numbers, hyphens, and underscores."),
  )

const optionalDateSchema = z
  .union([z.string(), z.null()])
  .transform((value) => value?.trim() || null)
  .refine((value) => value === null || isValidDateInput(value), "Enter a valid date.")

const optionalIntegerSchema = (minimum: number, maximum: number, label: string) =>
  z
    .union([z.number(), z.null()])
    .refine(
      (value) => value === null || (Number.isInteger(value) && value >= minimum && value <= maximum),
      `${label} must be a whole number from ${minimum} to ${maximum}.`,
    )

export const createCouponSchema = z
  .object({
    code: couponCodeSchema,
    discountType: z.enum(["PERCENTAGE", "FIXED_AMOUNT"]),
    discountValue: z.number().positive().max(100_000),
    usageLimit: optionalIntegerSchema(1, 1_000_000, "Usage limit"),
    minimumRentalDays: optionalIntegerSchema(
      MINIMUM_RENTAL_DAYS,
      MAX_RETURN_DATE_ADVANCE_DAYS,
      "Minimum rental days",
    ),
    startsOn: optionalDateSchema,
    expiresOn: optionalDateSchema,
    isActive: z.boolean().default(true),
    excludedCarIds: z.array(z.string().cuid()).max(1_000).default([]),
  })
  .superRefine((value, context) => {
    if (value.discountType === "PERCENTAGE") {
      const basisPoints = Math.round(value.discountValue * 100)

      if (value.discountValue > 100 || Math.abs(value.discountValue * 100 - basisPoints) > Number.EPSILON) {
        context.addIssue({
          code: "custom",
          path: ["discountValue"],
          message: "Percentage discounts must be from 0.01 to 100 with at most 2 decimal places.",
        })
      }
    } else {
      const cents = Math.round(value.discountValue * 100)

      if (Math.abs(value.discountValue * 100 - cents) > 0.000_001) {
        context.addIssue({
          code: "custom",
          path: ["discountValue"],
          message: "Fixed discounts can have at most 2 decimal places.",
        })
      }
    }

    if (value.startsOn && value.expiresOn && value.expiresOn < value.startsOn) {
      context.addIssue({
        code: "custom",
        path: ["expiresOn"],
        message: "Expiry date cannot be earlier than the start date.",
      })
    }

    if (new Set(value.excludedCarIds).size !== value.excludedCarIds.length) {
      context.addIssue({
        code: "custom",
        path: ["excludedCarIds"],
        message: "A car can only be excluded once.",
      })
    }
  })
  .transform((value) => ({
    code: value.code,
    discountType: value.discountType,
    percentageOffBasisPoints:
      value.discountType === "PERCENTAGE" ? Math.round(value.discountValue * 100) : null,
    fixedAmountCents: value.discountType === "FIXED_AMOUNT" ? Math.round(value.discountValue * 100) : null,
    usageLimit: value.usageLimit,
    minimumRentalDays: value.minimumRentalDays,
    startsOn: value.startsOn,
    expiresOn: value.expiresOn,
    isActive: value.isActive,
    excludedCarIds: value.excludedCarIds,
  }))

export const updateCouponStatusSchema = z.object({
  isActive: z.boolean(),
})

export const couponIdSchema = z.string().cuid("Choose a valid coupon.")

function isValidDateInput(value: string) {
  if (!dateInputPattern.test(value)) {
    return false
  }

  const [year, month, day] = value.split("-").map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))

  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
}

