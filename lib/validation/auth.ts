import { z } from "zod"
import { sanitizePlainText } from "@/lib/sanitize"

export const adminLoginSchema = z
  .object({
    email: z.string().email().max(255).transform((value) => sanitizePlainText(value).toLowerCase()),
    password: z.string().min(8).max(72),
  })
  .strict()
