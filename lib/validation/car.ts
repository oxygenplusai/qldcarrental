import { z } from "zod"
import { FIXED_CAR_TYPE_LABELS } from "@/lib/car-types"
import { isReservedCarSlug } from "@/lib/car-routes"
import { sanitizePlainText, sanitizeRichText } from "@/lib/sanitize"
import { slugify } from "@/lib/slug"

const sanitizedString = (maxLength: number) =>
  z
    .string()
    .min(1)
    .max(maxLength)
    .transform((value) => sanitizePlainText(value))
    .refine((value) => value.length > 0, "This field is required.")

const optionalPrice = z
  .number()
  .int()
  .min(0)
  .max(1_000_000)
  .nullable()
  .optional()
  .transform((value) => (value === null ? undefined : value))

const internalIdSchema = z.string().min(1).max(191)

export const carPayloadSchema = z
  .object({
    name: sanitizedString(120),
    slug: z.string().max(120).optional(),
    brand: sanitizedString(80),
    year: z.number().int().min(1900).max(2100).nullable().optional(),
    stateId: internalIdSchema,
    cityId: internalIdSchema,
    isListed: z.boolean().default(true),
    featured: z.boolean().default(false),
    pricePerDay: z.number().int().min(1).max(1_000_000),
    oldPricePerDay: optionalPrice,
    pricePerWeek: z.number().int().min(1).max(1_000_000),
    oldPricePerWeek: optionalPrice,
    pricePerMonth: z.number().int().min(1).max(1_000_000),
    oldPricePerMonth: optionalPrice,
    description: z
      .string()
      .min(20)
      .max(6_000)
      .transform((value) => sanitizeRichText(value))
      .refine((value) => value.length >= 20, "Description must be at least 20 characters."),
    filterOptionIds: z.array(internalIdSchema).default([]),
    imageIds: z.array(internalIdSchema).default([]),
    specification: z
      .object({
        unlimitedMileage: z.boolean().default(false),
        type: z.enum(FIXED_CAR_TYPE_LABELS),
        mileage: sanitizedString(40),
        engineSize: sanitizedString(40),
        fuelType: sanitizedString(80),
        bluetooth: z.boolean().default(false),
        cruiseControl: z.boolean().default(false),
        aux: z.boolean().default(false),
        usb: z.boolean().default(false),
        seatingCapacity: z.number().int().min(1).max(99),
        luggage: z.number().int().min(0).max(99),
        navigation: z.boolean().default(false),
        sunRoof: z.boolean().default(false),
        reverseCamera: z.boolean().default(false),
        parkingSensor: sanitizedString(80),
      })
      .strict(),
    includes: z
      .object({
        securityAmount: sanitizedString(80),
        deliveryCharges: sanitizedString(80),
        freeCancellation: z.boolean().default(false),
        freeDelivery30Days: z.boolean().default(false),
        support24x7: z.boolean().default(false),
        paymentType: sanitizedString(80),
      })
      .strict(),
  })
  .strict()
  .transform((value) => ({
    ...value,
    slug: slugify(value.slug || value.name),
  }))
  .refine((value) => !isReservedCarSlug(value.slug), {
    message: "This slug is reserved by the site. Choose a different slug.",
    path: ["slug"],
  })
