import { errors, SignJWT, jwtVerify } from "jose"
import type { AdminRole } from "@prisma/client"

export const SESSION_DURATION_SECONDS = 60 * 60 * 12
const encoder = new TextEncoder()

export type SessionTokenStatus = "valid" | "missing" | "invalid" | "expired"

export interface VerifiedAdminSessionToken {
  adminId: string
  email: string
  name: string
  role: AdminRole | null
  sessionId: string
  expiresAt: Date
}

function getSessionSecret() {
  const secret = process.env.ADMIN_SESSION_SECRET

  if (!secret) {
    throw new Error("ADMIN_SESSION_SECRET is not configured.")
  }

  return encoder.encode(secret)
}

export function getAdminSessionCookieName() {
  return process.env.NODE_ENV === "production" ? "__Host-rental-admin-session" : "rental-admin-session"
}

export function getSessionExpiryDate() {
  return new Date(Date.now() + SESSION_DURATION_SECONDS * 1000)
}

export function getAdminSessionCookieOptions(expiresAt: Date) {
  const maxAge = Math.max(0, Math.floor((expiresAt.getTime() - Date.now()) / 1000))

  return {
    httpOnly: true,
    sameSite: "strict" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
    expires: expiresAt,
  }
}

export function getClearedAdminSessionCookieOptions() {
  const expiresAt = new Date(0)

  return {
    ...getAdminSessionCookieOptions(expiresAt),
    maxAge: 0,
    expires: expiresAt,
  }
}

export async function createAdminSessionToken(
  admin: { id: string; email: string; name: string; role: AdminRole },
  sessionId: string,
  expiresAt: Date
) {
  return new SignJWT({
    email: admin.email,
    name: admin.name,
    role: admin.role,
    sid: sessionId,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(admin.id)
    .setIssuedAt()
    .setExpirationTime(Math.floor(expiresAt.getTime() / 1000))
    .sign(getSessionSecret())
}

export async function verifyAdminSessionTokenState(token?: string | null): Promise<{
  status: SessionTokenStatus
  session: VerifiedAdminSessionToken | null
}> {
  if (!token) {
    return {
      status: "missing",
      session: null,
    }
  }

  try {
    const { payload } = await jwtVerify(token, getSessionSecret(), {
      algorithms: ["HS256"],
    })

    if (
      !payload.sub ||
      typeof payload.email !== "string" ||
      typeof payload.sid !== "string" ||
      typeof payload.exp !== "number"
    ) {
      return {
        status: "invalid",
        session: null,
      }
    }

    return {
      status: "valid",
      session: {
        adminId: payload.sub,
        email: payload.email,
        name: typeof payload.name === "string" ? payload.name : "Admin",
        role: typeof payload.role === "string" ? (payload.role as AdminRole) : null,
        sessionId: payload.sid,
        expiresAt: new Date(payload.exp * 1000),
      },
    }
  } catch (error) {
    if (error instanceof errors.JWTExpired) {
      return {
        status: "expired",
        session: null,
      }
    }

    return {
      status: "invalid",
      session: null,
    }
  }
}

export async function verifyAdminSessionToken(token: string) {
  const result = await verifyAdminSessionTokenState(token)
  return result.status === "valid" ? result.session : null
}
