import { createHash } from "crypto"
import { headers } from "next/headers"
import { getClientIpFromForwardedFor } from "@/lib/auth/rate-limit"

type SecurityEventLevel = "info" | "warn" | "error"

type SecurityActor = {
  adminId?: string
  email?: string
}

type SecurityRequestContext = {
  method?: string
  path?: string
  ip?: string
  userAgent?: string
}

type SecurityEventDetails = Record<string, boolean | number | string | null | undefined>

export type SecurityEventPayload = {
  event: string
  level?: SecurityEventLevel
  actor?: SecurityActor
  request?: SecurityRequestContext
  details?: SecurityEventDetails
}

function maskEmail(email: string) {
  const normalized = email.trim().toLowerCase()
  const [localPart = "", domain = ""] = normalized.split("@")

  if (!localPart || !domain) {
    return normalized
  }

  const visibleLocal = localPart.slice(0, Math.min(2, localPart.length))
  return `${visibleLocal}${"*".repeat(Math.max(0, localPart.length - visibleLocal.length))}@${domain}`
}

function hashIdentifier(value: string) {
  return createHash("sha256").update(value).digest("hex")
}

function sanitizeActor(actor?: SecurityActor) {
  if (!actor) {
    return undefined
  }

  const normalizedEmail = actor.email?.trim().toLowerCase()

  return {
    adminId: actor.adminId,
    emailMasked: normalizedEmail ? maskEmail(normalizedEmail) : undefined,
    emailHash: normalizedEmail ? hashIdentifier(normalizedEmail) : undefined,
  }
}

function sanitizeDetails(details?: SecurityEventDetails) {
  if (!details) {
    return undefined
  }

  return Object.fromEntries(
    Object.entries(details).filter(([, value]) => value !== undefined)
  )
}

export async function getSecurityRequestContext(
  request?: Request,
  overrides?: Partial<SecurityRequestContext>
): Promise<SecurityRequestContext> {
  const resolvedHeaders = request ? request.headers : await headers()
  const forwardedFor = resolvedHeaders.get("x-forwarded-for")
  const userAgent = resolvedHeaders.get("user-agent")

  return {
    method: overrides?.method ?? request?.method,
    path: overrides?.path ?? (request ? new URL(request.url).pathname : undefined),
    ip: overrides?.ip ?? getClientIpFromForwardedFor(forwardedFor),
    userAgent: overrides?.userAgent ?? userAgent ?? undefined,
  }
}

export function logSecurityEvent({
  event,
  level = "info",
  actor,
  request,
  details,
}: SecurityEventPayload) {
  const payload = {
    timestamp: new Date().toISOString(),
    category: "security",
    event,
    actor: sanitizeActor(actor),
    request,
    details: sanitizeDetails(details),
  }

  const serializedPayload = JSON.stringify(payload)

  if (level === "warn") {
    console.warn(serializedPayload)
    return
  }

  if (level === "error") {
    console.error(serializedPayload)
    return
  }

  console.info(serializedPayload)
}
