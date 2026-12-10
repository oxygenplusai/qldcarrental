import { z } from "zod"
import { sanitizePlainText } from "@/lib/sanitize"

const locationNameSchema = z
  .string()
  .min(1)
  .max(120)
  .transform((value) => sanitizePlainText(value))
  .refine((value) => value.length > 0, "Name is required.")

const internalIdSchema = z.string().min(1).max(191)

export const locationStateSchema = z
  .object({
    name: locationNameSchema,
  })
  .strict()

export const locationCitySchema = z
  .object({
    stateId: internalIdSchema,
    name: locationNameSchema,
  })
  .strict()
