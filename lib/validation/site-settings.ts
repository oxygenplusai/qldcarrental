import { z } from "zod"

export const heroSettingsPayloadSchema = z.object({
  heroImageId: z.string().trim().max(191).nullable().optional(),
  heroHeading: z.string().trim().max(180).nullable().optional(),
  heroSubheading: z.string().trim().max(220).nullable().optional(),
})
