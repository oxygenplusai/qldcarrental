import { handlePublicApiError, noStoreJson } from "@/lib/api"
import { createCheckoutAccessCookieHeader } from "@/lib/checkout-access"
import { enforcePublicRateLimit } from "@/lib/public-rate-limit"
import { createTemporaryCheckoutSession } from "@/lib/services/checkout-session"

export const runtime = "nodejs"

export async function POST(request: Request) {
  try {
    await enforcePublicRateLimit(request, "reservation_checkout_session")
    const { accessToken, ...result } = await createTemporaryCheckoutSession(await request.json())
    const response = noStoreJson(result, { status: 201 })

    response.headers.append(
      "Set-Cookie",
      createCheckoutAccessCookieHeader({
        publicId: result.checkoutSession.id,
        accessToken,
        expiresAt: result.checkoutSession.expiresAt,
      }),
    )

    return response
  } catch (error) {
    return handlePublicApiError(error, "Unable to prepare checkout right now.")
  }
}
