import { z } from "zod"
import { couponCodeSchema } from "./coupons"
import { isReservationLocation } from "../reservation-options"
import {
  MAX_ADVANCE_BOOKING_MONTHS,
  MAX_RETURN_DATE_ADVANCE_DAYS,
  MINIMUM_RENTAL_DAYS,
} from "../reservation-constants"
import { sanitizePlainText } from "../sanitize"

export { MAX_ADVANCE_BOOKING_MONTHS, MAX_RETURN_DATE_ADVANCE_DAYS, MINIMUM_RENTAL_DAYS }
export const paymentOptionSchema = z.enum(["FULL", "DEPOSIT_25"])
export const coverageOptionSchema = z.enum(["STANDARD_EXCESS", "EXCESS_REDUCTION"]).default("STANDARD_EXCESS")

const dateInputSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a valid date.")
  .refine((value) => isValidDateInput(value), "Use a valid date.")

const timeInputSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use a valid time.")

const internalIdSchema = z.string().min(1, "Choose a car.").max(191, "Choose a valid car.")
const extraSlugSchema = z
  .string()
  .min(1, "Choose a valid extra.")
  .max(120, "Choose a valid extra.")
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Choose a valid extra.")
  .refine((value) => value !== "refuelling-recharging", "Choose a valid extra.")

const locationFieldSchema = z
  .string()
  .min(1, "Choose a location.")
  .max(160, "Choose a valid location.")
  .transform((value) => sanitizePlainText(value))
  .refine((value) => value.length > 0, "Choose a location.")
  .refine((value) => isReservationLocation(value), "Choose a valid location.")

export const quotePricingRequestSchema = z
  .object({
    carId: internalIdSchema,
    pickupDate: dateInputSchema,
    pickupTime: timeInputSchema,
    returnDate: dateInputSchema,
    returnTime: timeInputSchema,
    pickupLocation: locationFieldSchema,
    sameReturnLocation: z.boolean().default(true),
    returnLocation: locationFieldSchema.optional(),
    extras: z.array(extraSlugSchema).max(30, "Choose fewer extras.").default([]),
    coverageOption: coverageOptionSchema,
    paymentOption: paymentOptionSchema,
    couponCode: couponCodeSchema.optional(),
  })
  .superRefine((value, context) => {
    const rentalDays = dateInputToDayNumber(value.returnDate) - dateInputToDayNumber(value.pickupDate)

    if (rentalDays < 1) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Return date must be after pickup date.",
        path: ["returnDate"],
      })
    }

    const seenExtras = new Set<string>()

    for (const extraSlug of value.extras) {
      if (seenExtras.has(extraSlug)) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Each extra can only be selected once.",
          path: ["extras"],
        })
        break
      }

      seenExtras.add(extraSlug)
    }

    if (!value.sameReturnLocation && !value.returnLocation) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Choose a return location.",
        path: ["returnLocation"],
      })
    }
  })

export type QuotePricingRequest = z.infer<typeof quotePricingRequestSchema>

export function isValidDateInput(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)

  if (!match) {
    return false
  }

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(Date.UTC(year, month - 1, day))

  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
}

export function dateInputToDayNumber(value: string) {
  const [year, month, day] = value.split("-").map(Number)

  return Math.floor(Date.UTC(year, month - 1, day) / 86_400_000)
}

export function addDaysToDateInput(value: string, days: number) {
  if (!isValidDateInput(value) || !Number.isInteger(days)) {
    return ""
  }

  const date = new Date((dateInputToDayNumber(value) + days) * 86_400_000)

  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`
}

export function addMonthsToDateInput(value: string, months: number) {
  const [year, month, day] = value.split("-").map(Number)
  const targetMonthIndex = year * 12 + month - 1 + months
  const targetYear = Math.floor(targetMonthIndex / 12)
  const targetMonth = targetMonthIndex % 12
  const lastDayOfTargetMonth = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate()
  const targetDay = Math.min(day, lastDayOfTargetMonth)

  return `${targetYear}-${String(targetMonth + 1).padStart(2, "0")}-${String(targetDay).padStart(2, "0")}`
}
