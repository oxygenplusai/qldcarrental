import { z } from "zod"
import countryLabels from "react-phone-number-input/locale/en.json"
import { sanitizeLongFormText, sanitizePlainText } from "../sanitize"
import { quotePricingRequestSchema } from "./pricing"

export const checkoutSessionPublicIdSchema = z
  .string()
  .min(1, "Choose a checkout session.")
  .max(80, "Choose a valid checkout session.")
  .regex(/^cs_[A-Za-z0-9_-]+$/, "Choose a valid checkout session.")

export const checkoutSessionAccessTokenSchema = z
  .string()
  .min(1, "Choose a valid checkout session.")
  .max(80, "Choose a valid checkout session.")
  .regex(/^at_[A-Za-z0-9_-]+$/, "Choose a valid checkout session.")

const countryCodes = new Set<string>(Object.keys(countryLabels))

const customerNameSchema = z
  .string()
  .min(2, "Enter the customer's full name.")
  .max(120, "Enter a shorter full name.")
  .transform((value) => sanitizePlainText(value))
  .refine((value) => value.length >= 2, "Enter the customer's full name.")

const phoneSchema = z
  .string()
  .min(6, "Enter a valid phone number.")
  .max(32, "Enter a valid phone number.")
  .regex(/^\+?[0-9 ()-]+$/, "Enter a valid phone number.")
  .transform((value) => sanitizePlainText(value))

const countryCodeSchema = z
  .string()
  .regex(/^[A-Z]{2}$/, "Choose a country of origin.")
  .refine((value) => countryCodes.has(value), "Choose a valid country of origin.")

const citySchema = z
  .string()
  .min(1, "Enter the customer's city.")
  .max(120, "Enter a shorter city.")
  .transform((value) => sanitizePlainText(value))
  .refine((value) => value.length > 0, "Enter the customer's city.")

const addressLineSchema = z
  .string()
  .min(1, "Enter the customer's address.")
  .max(220, "Enter a shorter address.")
  .transform((value) => sanitizePlainText(value))
  .refine((value) => value.length > 0, "Enter the customer's address.")

const commentsSchema = z
  .string()
  .max(1_000, "Enter shorter comments.")
  .transform((value) => sanitizeLongFormText(value))
  .optional()
  .default("")

export const checkoutCustomerDetailsSchema = z.object({
  fullName: customerNameSchema,
  email: z.string().email("Enter a valid email address.").max(254, "Enter a shorter email address."),
  phone: phoneSchema,
  countryOfOrigin: countryCodeSchema,
  city: citySchema,
  addressLine: addressLineSchema,
  comments: commentsSchema,
})

export const createCheckoutSessionRequestSchema = quotePricingRequestSchema.and(
  z.object({
    customerDetails: checkoutCustomerDetailsSchema,
    acceptedTerms: z
      .boolean()
      .refine((value) => value, "Accept the rental terms and conditions before payment."),
  })
)

export type CreateCheckoutSessionRequest = z.infer<typeof createCheckoutSessionRequestSchema>
