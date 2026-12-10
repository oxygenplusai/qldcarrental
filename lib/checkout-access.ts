import { createHash } from "node:crypto"

export function getCheckoutAccessCookieName(publicId: string) {
  const suffix = createHash("sha256").update(publicId).digest("hex").slice(0, 24)
  return `qch_checkout_${suffix}`
}

export function createCheckoutAccessCookieHeader(input: {
  publicId: string
  accessToken: string
  expiresAt: string
}) {
  const expiresAt = new Date(input.expiresAt)
  const maxAgeSeconds = Math.max(1, Math.floor((expiresAt.getTime() - Date.now()) / 1_000))
  const attributes = [
    `${getCheckoutAccessCookieName(input.publicId)}=${encodeURIComponent(input.accessToken)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAgeSeconds}`,
  ]

  if (process.env.NODE_ENV === "production") {
    attributes.push("Secure")
  }

  return attributes.join("; ")
}
