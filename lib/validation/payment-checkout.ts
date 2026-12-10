import { z } from "zod"
import {
  checkoutSessionAccessTokenSchema,
  checkoutSessionPublicIdSchema,
} from "./checkout-session"

export const startPaymentCheckoutRequestSchema = z.object({
  checkoutSessionId: checkoutSessionPublicIdSchema,
})

export const authorizedPaymentCheckoutRequestSchema = startPaymentCheckoutRequestSchema.extend({
  accessToken: checkoutSessionAccessTokenSchema,
})

export type AuthorizedPaymentCheckoutRequest = z.infer<typeof authorizedPaymentCheckoutRequestSchema>
