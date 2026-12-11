import { z } from "zod"
import { ApiError } from "./api"

const cloudflareSendEmailResponseSchema = z.object({
  success: z.boolean(),
  errors: z.array(z.object({ code: z.number().optional(), message: z.string().optional() })).default([]),
  result: z
    .object({
      delivered: z.array(z.string()).default([]),
      queued: z.array(z.string()).default([]),
      message_id: z.string().optional(),
    })
    .nullable()
    .optional(),
})
const cloudflareEmailTimeoutMs = 7_000

export interface SendCloudflareEmailInput {
  to: string | string[]
  subject: string
  html: string
  text: string
  replyTo?: string
}

export interface SendCloudflareEmailResult {
  messageId: string | null
  delivered: string[]
  queued: string[]
}

export async function sendCloudflareEmail(input: SendCloudflareEmailInput): Promise<SendCloudflareEmailResult> {
  const config = getCloudflareEmailConfig()
  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(config.accountId)}/email/sending/send`,
    {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${config.apiToken}`,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(cloudflareEmailTimeoutMs),
      body: JSON.stringify({
        to: input.to,
        from: {
          address: config.fromAddress,
          name: config.fromName,
        },
        reply_to: input.replyTo ?? config.replyTo,
        subject: input.subject,
        html: input.html,
        text: input.text,
      }),
    }
  )
  const payload = cloudflareSendEmailResponseSchema.parse(await response.json().catch(() => null))

  const hasDeliveryResult = Boolean(
    payload.result &&
      (payload.result.message_id || payload.result.delivered.length > 0 || payload.result.queued.length > 0),
  )

  if (!response.ok || !payload.success || !hasDeliveryResult) {
    throw new ApiError(
      getCloudflareEmailErrorMessage(payload.errors),
      response.ok ? 502 : response.status || 502,
    )
  }

  return {
    messageId: payload.result?.message_id ?? null,
    delivered: payload.result?.delivered ?? [],
    queued: payload.result?.queued ?? [],
  }
}

function getCloudflareEmailConfig() {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID?.trim()
  const apiToken = process.env.CLOUDFLARE_EMAIL_API_TOKEN?.trim()
  const fromAddress = process.env.CLOUDFLARE_EMAIL_FROM_ADDRESS?.trim() || "info@qldcarhire.com.au"
  const fromName = process.env.CLOUDFLARE_EMAIL_FROM_NAME?.trim() || "Queensland Car Rental"
  const replyTo = process.env.CLOUDFLARE_EMAIL_REPLY_TO?.trim() || fromAddress

  if (!accountId || !apiToken) {
    throw new ApiError("Cloudflare email credentials are not configured.", 500)
  }

  return {
    accountId,
    apiToken,
    fromAddress,
    fromName,
    replyTo,
  }
}

function getCloudflareEmailErrorMessage(errors: Array<{ code?: number; message?: string }>) {
  const firstError = errors[0]

  if (!firstError) {
    return "Cloudflare could not send the confirmation email."
  }

  return firstError.message || String(firstError.code) || "Cloudflare could not send the confirmation email."
}
