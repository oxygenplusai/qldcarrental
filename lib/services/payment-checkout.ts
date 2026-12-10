import { ApiError } from "../api"
import { prisma } from "../prisma"
import { authorizedPaymentCheckoutRequestSchema } from "../validation/payment-checkout"
import { createStripeCheckout, type StripeCheckoutResult } from "./stripe-checkout"

interface CreatePaymentCheckoutDependencies {
  authorize?: (checkoutSessionId: string, accessToken: string) => Promise<boolean>
  stripeCheckoutCreator?: (input: {
    checkoutSessionId: string
    accessToken: string
  }) => Promise<StripeCheckoutResult>
}

export interface PaymentCheckoutResult {
  checkoutUrl: string
  checkoutSession: {
    id: string
    confirmationNumber: string
    status: "PAYMENT_STARTED"
    expiresAt: string
  }
  payment: {
    provider: "STRIPE"
    environment: "test" | "live"
  }
}

export async function createPaymentCheckout(
  rawInput: unknown,
  dependencies: CreatePaymentCheckoutDependencies = {},
): Promise<PaymentCheckoutResult> {
  const input = authorizedPaymentCheckoutRequestSchema.parse(rawInput)
  const authorize = dependencies.authorize ?? authorizeCheckoutAccess

  if (!(await authorize(input.checkoutSessionId, input.accessToken))) {
    throw new ApiError("Checkout session was not found.", 404)
  }

  return (dependencies.stripeCheckoutCreator ?? createStripeCheckout)(input)
}

async function authorizeCheckoutAccess(checkoutSessionId: string, accessToken: string) {
  const session = await prisma.checkoutSession.findFirst({
    where: {
      publicId: checkoutSessionId,
      accessToken,
    },
    select: { id: true },
  })

  return Boolean(session)
}
