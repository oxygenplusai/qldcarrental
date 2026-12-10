import { cookies } from "next/headers"
import { ApiError, handlePublicApiError, noStoreJson } from "@/lib/api"
import { getCheckoutAccessCookieName } from "@/lib/checkout-access"
import { createCheckoutAccessCookieHeader } from "@/lib/checkout-access"
import { enforcePublicRateLimit } from "@/lib/public-rate-limit"
import { createPaymentCheckout } from "@/lib/services/payment-checkout"
import { startPaymentCheckoutRequestSchema } from "@/lib/validation/payment-checkout"

export const runtime = "nodejs"

export async function POST(request: Request) {
  try {
    await enforcePublicRateLimit(request, "reservation_payment_checkout")
    const input = startPaymentCheckoutRequestSchema.parse(await request.json())
    const cookieStore = await cookies()
    const accessToken = cookieStore.get(getCheckoutAccessCookieName(input.checkoutSessionId))?.value

    if (!accessToken) {
      throw new ApiError("Checkout session was not found.", 404)
    }

    const result = await createPaymentCheckout({
      ...input,
      accessToken,
    })

    const response = noStoreJson(result)
    response.headers.append(
      "Set-Cookie",
      createCheckoutAccessCookieHeader({
        publicId: input.checkoutSessionId,
        accessToken,
        expiresAt: result.checkoutSession.expiresAt,
      }),
    )

    return response
  } catch (error) {
    return handlePublicApiError(error, "Unable to start secure checkout right now.")
  }
}
