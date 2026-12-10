import { handlePublicApiError, noStoreJson } from "@/lib/api"
import { enforcePublicRateLimit } from "@/lib/public-rate-limit"
import { releaseExpiredCouponReservations } from "@/lib/services/coupons"
import { createReservationPricingQuote } from "@/lib/services/pricing"
import { quotePricingRequestSchema } from "@/lib/validation/pricing"

export const runtime = "nodejs"

export async function POST(request: Request) {
  try {
    await enforcePublicRateLimit(request, "reservation_quote")
    const input = quotePricingRequestSchema.parse(await request.json())

    if (input.couponCode) {
      await releaseExpiredCouponReservations(new Date())
    }

    const quote = await createReservationPricingQuote(input)

    return noStoreJson({ quote })
  } catch (error) {
    return handlePublicApiError(error, "Unable to calculate booking price right now.")
  }
}
