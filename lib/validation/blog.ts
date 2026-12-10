import { z } from "zod"
import { sanitizeLongFormText, sanitizePlainText } from "@/lib/sanitize"
import { slugify } from "@/lib/slug"

const sanitizedString = (maxLength: number) =>
  z
    .string()
    .min(1)
    .max(maxLength)
    .transform((value) => sanitizePlainText(value))
    .refine((value) => value.length > 0, "This field is required.")

const internalIdSchema = z.string().min(1).max(191)

export const blogPostPayloadSchema = z
  .object({
    title: sanitizedString(160),
    slug: z.string().max(160).optional(),
    featuredImageId: internalIdSchema,
    excerpt: z
      .string()
      .min(10)
      .max(320)
      .transform((value) => sanitizePlainText(value))
      .refine((value) => value.length >= 10, "Excerpt must be at least 10 characters."),
    content: z
      .string()
      .min(30)
      .max(30_000)
      .transform((value) => sanitizeLongFormText(value))
      .refine((value) => value.length >= 30, "Content must be at least 30 characters."),
  })
  .strict()
  .transform((value) => ({
    ...value,
    slug: slugify(value.slug || value.title),
  }))
