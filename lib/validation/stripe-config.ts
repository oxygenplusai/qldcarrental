import { z } from "zod"

const stripeSecretKeySchema = z
  .string()
  .trim()
  .regex(/^(?:sk|rk)_(?:test|live)_[A-Za-z0-9_]{16,}$/, "must be a valid Stripe secret or restricted API key")

const stripeWebhookSecretSchema = z
  .string()
  .trim()
  .regex(/^whsec_[A-Za-z0-9]{16,}$/, "must be a valid Stripe webhook signing secret")

const siteUrlSchema = z
  .string()
  .trim()
  .url()
  .transform((value, context) => {
    const url = new URL(value)
    const isLocalhost = ["localhost", "127.0.0.1", "::1"].includes(url.hostname)

    if (!isLocalhost && url.protocol !== "https:") {
      context.addIssue({
        code: "custom",
        message: "must use HTTPS outside local development",
      })

      return z.NEVER
    }

    if (url.username || url.password) {
      context.addIssue({
        code: "custom",
        message: "must not contain credentials",
      })

      return z.NEVER
    }

    url.pathname = url.pathname.replace(/\/$/, "") || "/"
    url.search = ""
    url.hash = ""

    return url.toString().replace(/\/$/, "")
  })

const stripeServerEnvironmentSchema = z.object({
  secretKey: stripeSecretKeySchema,
  webhookSecret: stripeWebhookSecretSchema,
  siteUrl: siteUrlSchema,
})

export interface StripeServerConfig {
  secretKey: string
  webhookSecret: string
  siteUrl: string
  environment: "test" | "live"
}

export class StripeConfigurationError extends Error {
  readonly fields: string[]

  constructor(fields: string[]) {
    super(`Invalid Stripe server configuration: ${fields.join(", ")}.`)
    this.name = "StripeConfigurationError"
    this.fields = fields
  }
}

export function resolveStripeServerConfig(
  env: Record<string, string | undefined> = process.env,
): StripeServerConfig {
  const parsed = stripeServerEnvironmentSchema.safeParse({
    secretKey: env.STRIPE_SECRET_KEY,
    webhookSecret: env.STRIPE_WEBHOOK_SECRET,
    siteUrl: env.NEXT_PUBLIC_SITE_URL,
  })

  if (!parsed.success) {
    const fields = [...new Set(parsed.error.issues.map((issue) => mapConfigField(issue.path[0])))]
    throw new StripeConfigurationError(fields)
  }

  return {
    ...parsed.data,
    environment: parsed.data.secretKey.includes("_live_") ? "live" : "test",
  }
}

function mapConfigField(field: PropertyKey | undefined) {
  switch (field) {
    case "secretKey":
      return "STRIPE_SECRET_KEY"
    case "webhookSecret":
      return "STRIPE_WEBHOOK_SECRET"
    case "siteUrl":
      return "NEXT_PUBLIC_SITE_URL"
    default:
      return "Stripe configuration"
  }
}
