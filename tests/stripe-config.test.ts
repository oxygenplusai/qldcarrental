import assert from "node:assert/strict"
import { describe, it } from "node:test"
import {
  resolveStripeServerConfig,
  StripeConfigurationError,
} from "../lib/validation/stripe-config"

const validEnvironment: Record<string, string | undefined> = {
  STRIPE_SECRET_KEY: `rk_test_${"a".repeat(24)}`,
  STRIPE_WEBHOOK_SECRET: `whsec_${"b".repeat(24)}`,
  NEXT_PUBLIC_SITE_URL: "https://qldcarhire.com.au",
}

describe("Stripe server configuration", () => {
  it("accepts Stripe sandbox credentials", () => {
    const config = resolveStripeServerConfig(validEnvironment)

    assert.equal(config.environment, "test")
    assert.equal(config.siteUrl, "https://qldcarhire.com.au")
  })

  it("normalizes the site URL", () => {
    const config = resolveStripeServerConfig({
      ...validEnvironment,
      NEXT_PUBLIC_SITE_URL: "https://qldcarhire.com.au/path/?ignored=true#ignored",
    })

    assert.equal(config.siteUrl, "https://qldcarhire.com.au/path")
  })

  it("reports missing required variables without exposing values", () => {
    assert.throws(
      () => resolveStripeServerConfig({}),
      (error: unknown) => {
        assert.ok(error instanceof StripeConfigurationError)
        assert.deepEqual(error.fields, ["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET", "NEXT_PUBLIC_SITE_URL"])
        assert.doesNotMatch(error.message, /sk_|rk_|whsec_/)
        return true
      },
    )
  })

  it("rejects malformed keys, webhook secrets, and public HTTP origins", () => {
    assert.throws(
      () =>
        resolveStripeServerConfig({
          STRIPE_SECRET_KEY: "not-a-key",
          STRIPE_WEBHOOK_SECRET: "not-a-webhook-secret",
          NEXT_PUBLIC_SITE_URL: "http://qldcarhire.com.au",
        }),
      (error: unknown) => {
        assert.ok(error instanceof StripeConfigurationError)
        assert.deepEqual(error.fields, [
          "STRIPE_SECRET_KEY",
          "STRIPE_WEBHOOK_SECRET",
          "NEXT_PUBLIC_SITE_URL",
        ])
        return true
      },
    )
  })

  it("allows HTTP only for local development", () => {
    const config = resolveStripeServerConfig({
      ...validEnvironment,
      NEXT_PUBLIC_SITE_URL: "http://localhost:3000/",
    })

    assert.equal(config.siteUrl, "http://localhost:3000")
  })
})
