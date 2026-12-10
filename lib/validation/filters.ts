import { z } from "zod"
import { sanitizePlainText } from "@/lib/sanitize"

const filterNameSchema = z
  .string()
  .min(1)
  .max(80)
  .transform((value) => sanitizePlainText(value))
  .refine((value) => value.length > 0, "Name is required.")

const internalIdSchema = z.string().min(1).max(191)

export const filterCategorySchema = z
  .object({
    name: filterNameSchema,
    sortOrder: z.number().int().min(0).max(999).default(0),
  })
  .strict()

export const filterOptionSchema = z
  .object({
    name: filterNameSchema,
    categoryId: internalIdSchema,
    logoImageId: internalIdSchema.nullable().optional(),
    sortOrder: z.number().int().min(0).max(999).default(0),
  })
  .strict()
