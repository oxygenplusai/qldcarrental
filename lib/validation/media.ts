import { z } from "zod"
import { sanitizePlainText } from "@/lib/sanitize"

export const mediaUploadPayloadSchema = z
  .object({
    altText: z
      .string()
      .max(255)
      .optional()
      .transform((value) => {
        if (!value) {
          return null
        }

        const sanitized = sanitizePlainText(value)
        return sanitized.length > 0 ? sanitized : null
      }),
  })
  .strict()

