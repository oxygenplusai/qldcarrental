import assert from "node:assert/strict"
import { describe, it } from "node:test"
import Stripe from "stripe"
import { POST } from "../app/api/stripe/webhook/route"
import {
  constructStripeWebhookEvent,
  StripeWebhookAuthenticationError,
} from "../lib/stripe"

const webhookUrl = "https://qldcarhire.test/api/stripe/webhook"
const webhookSecret = `whsec_${"b".repeat(24)}`
const validBody = JSON.stringify({
  id: "evt_signature_test",
  object: "event",
  api_version: "2026-09-30.endive",
  created: Math.floor(Date.now() / 1_000),
  data: { object: { id: "cs_test_signature", object: "checkout.session" } },
  livemode: false,
  pending_webhooks: 1,
  request: { id: null, idempotency_key: null },
  type: "checkout.session.completed",
})

describe("Stripe webhook route authentication", () => {
  it("verifies an exact raw body using the official Stripe SDK", async () => {
    await withStripeWebhookEnv(async () => {
      const signature = signBody(validBody)
      const event = constructStripeWebhookEvent(validBody, signature)

      assert.equal(event.id, "evt_signature_test")
      assert.equal(event.type, "checkout.session.completed")
    })
  })

  it("rejects a missing signature", async () => {
    const response = await withStripeWebhookEnv(() =>
      POST(new Request(webhookUrl, { method: "POST", body: validBody })),
    )

    assert.equal(response.status, 400)
    assert.deepEqual(await response.json(), { error: "Invalid Stripe webhook signature." })
  })

  it("rejects an invalid signature", async () => {
    const response = await withStripeWebhookEnv(() =>
      POST(
        new Request(webhookUrl, {
          method: "POST",
          body: validBody,
          headers: { "stripe-signature": "t=1,v1=invalid" },
        }),
      ),
    )

    assert.equal(response.status, 400)
  })

  it("rejects a modified body signed for different bytes", async () => {
    const signature = signBody(validBody)
    const modifiedBody = validBody.replace("evt_signature_test", "evt_modified_test")
    const response = await withStripeWebhookEnv(() =>
      POST(
        new Request(webhookUrl, {
          method: "POST",
          body: modifiedBody,
          headers: { "stripe-signature": signature },
        }),
      ),
    )

    assert.equal(response.status, 400)
  })

  it("rejects a valid but stale signature", async () => {
    await withStripeWebhookEnv(async () => {
      const staleTimestamp = Math.floor(Date.now() / 1_000) - 301
      const signature = signBody(validBody, staleTimestamp)

      assert.throws(
        () => constructStripeWebhookEvent(validBody, signature),
        (error: unknown) => error instanceof StripeWebhookAuthenticationError,
      )
    })
  })
})

async function withStripeWebhookEnv<T>(callback: () => Promise<T>) {
  const previous = {
    secretKey: process.env.STRIPE_SECRET_KEY,
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
    siteUrl: process.env.NEXT_PUBLIC_SITE_URL,
  }

  process.env.STRIPE_SECRET_KEY = `rk_test_${"a".repeat(24)}`
  process.env.STRIPE_WEBHOOK_SECRET = webhookSecret
  process.env.NEXT_PUBLIC_SITE_URL = "https://qldcarhire.test"

  try {
    return await callback()
  } finally {
    process.env.STRIPE_SECRET_KEY = previous.secretKey
    process.env.STRIPE_WEBHOOK_SECRET = previous.webhookSecret
    process.env.NEXT_PUBLIC_SITE_URL = previous.siteUrl
  }
}

function signBody(payload: string, timestamp = Math.floor(Date.now() / 1_000)) {
  return Stripe.webhooks.generateTestHeaderString({
    payload,
    secret: webhookSecret,
    timestamp,
  })
}
