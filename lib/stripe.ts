import "server-only"

import Stripe from "stripe"
import { resolveStripeServerConfig } from "./validation/stripe-config"

let stripeClient: Stripe | null = null

export class StripeWebhookAuthenticationError extends Error {
  constructor() {
    super("Invalid Stripe webhook signature.")
    this.name = "StripeWebhookAuthenticationError"
  }
}

export function getStripeClient() {
  const config = resolveStripeServerConfig()

  if (!stripeClient) {
    stripeClient = new Stripe(config.secretKey, {
      appInfo: {
        name: "Queensland Car Rental",
      },
      maxNetworkRetries: 2,
    })
  }

  return stripeClient
}

export function getStripeWebhookSecret() {
  return resolveStripeServerConfig().webhookSecret
}

export function constructStripeWebhookEvent(rawBody: string, signature: string | null) {
  if (!signature) {
    throw new StripeWebhookAuthenticationError()
  }

  const stripe = getStripeClient()
  const webhookSecret = getStripeWebhookSecret()

  try {
    return stripe.webhooks.constructEvent(rawBody, signature, webhookSecret)
  } catch {
    throw new StripeWebhookAuthenticationError()
  }
}

export function getStripeEnvironment() {
  return resolveStripeServerConfig().environment
}

export function getStripeSiteUrl() {
  return resolveStripeServerConfig().siteUrl
}

export async function expireStripeCheckoutSession(checkoutId: string) {
  const stripe = getStripeClient()
  await stripe.checkout.sessions.expire(checkoutId)
}
