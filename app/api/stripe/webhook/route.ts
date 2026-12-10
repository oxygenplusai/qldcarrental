import { jsonError, noStoreJson } from "@/lib/api"
import { processStripeWebhook } from "@/lib/services/stripe-webhook"
import { constructStripeWebhookEvent, StripeWebhookAuthenticationError } from "@/lib/stripe"

export const runtime = "nodejs"

export async function POST(request: Request) {
  const rawBody = await request.text()
  const signature = request.headers.get("stripe-signature")

  try {
    const event = constructStripeWebhookEvent(rawBody, signature)
    const result = await processStripeWebhook(event)

    return noStoreJson(result)
  } catch (error) {
    if (error instanceof StripeWebhookAuthenticationError) {
      return jsonError("Invalid Stripe webhook signature.", 400)
    }

    console.error("Failed to process Stripe webhook.", error)
    return jsonError("Unable to process Stripe webhook.", 500)
  }
}
