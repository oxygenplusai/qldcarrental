import assert from "node:assert/strict"
import { afterEach, describe, it } from "node:test"
import { ApiError } from "../lib/api"
import { sendCloudflareEmail } from "../lib/cloudflare-email"

const originalFetch = globalThis.fetch
const emailEnvironment = [
  "CLOUDFLARE_ACCOUNT_ID",
  "CLOUDFLARE_EMAIL_API_TOKEN",
  "CLOUDFLARE_EMAIL_FROM_ADDRESS",
  "CLOUDFLARE_EMAIL_FROM_NAME",
  "CLOUDFLARE_EMAIL_REPLY_TO",
] as const
const originalEnvironment = Object.fromEntries(
  emailEnvironment.map((name) => [name, process.env[name]]),
)

afterEach(() => {
  globalThis.fetch = originalFetch

  for (const name of emailEnvironment) {
    const value = originalEnvironment[name]

    if (value === undefined) {
      delete process.env[name]
    } else {
      process.env[name] = value
    }
  }
})

describe("Cloudflare email delivery", { concurrency: 1 }, () => {
  it("returns the provider delivery result for a successful response", async () => {
    configureEmailEnvironment()
    globalThis.fetch = async () =>
      Response.json({
        success: true,
        errors: [],
        result: {
          delivered: ["customer@example.com"],
          queued: [],
          message_id: "message_123",
        },
      })

    const result = await sendCloudflareEmail(message())

    assert.deepEqual(result, {
      messageId: "message_123",
      delivered: ["customer@example.com"],
      queued: [],
    })
  })

  it("preserves Cloudflare's error when a failed envelope contains result null", async () => {
    configureEmailEnvironment()
    globalThis.fetch = async () =>
      Response.json(
        {
          success: false,
          errors: [{ code: 9106, message: "Email destination is not verified." }],
          result: null,
        },
        { status: 400 },
      )

    await assert.rejects(
      () => sendCloudflareEmail(message()),
      (error: unknown) =>
        error instanceof ApiError &&
        error.status === 400 &&
        error.message === "Email destination is not verified.",
    )
  })

  it("does not mark an empty successful envelope as delivered", async () => {
    configureEmailEnvironment()
    globalThis.fetch = async () =>
      Response.json({
        success: true,
        errors: [],
        result: null,
      })

    await assert.rejects(
      () => sendCloudflareEmail(message()),
      (error: unknown) =>
        error instanceof ApiError &&
        error.status === 502 &&
        error.message === "Cloudflare could not send the confirmation email.",
    )
  })
})

function configureEmailEnvironment() {
  process.env.CLOUDFLARE_ACCOUNT_ID = "account_test"
  process.env.CLOUDFLARE_EMAIL_API_TOKEN = "token_test"
  process.env.CLOUDFLARE_EMAIL_FROM_ADDRESS = "info@example.com"
  process.env.CLOUDFLARE_EMAIL_FROM_NAME = "Test Rental"
  process.env.CLOUDFLARE_EMAIL_REPLY_TO = "reply@example.com"
}

function message() {
  return {
    to: "customer@example.com",
    subject: "Booking confirmation",
    html: "<p>Confirmed</p>",
    text: "Confirmed",
  }
}
