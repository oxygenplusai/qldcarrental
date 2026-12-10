import { cookies } from "next/headers"
import type { AdminRole } from "@prisma/client"
import { ApiError } from "@/lib/api"
import { prisma } from "@/lib/prisma"
import type { AdminIdentity } from "@/lib/types"
import {
  createAdminSessionToken,
  getAdminSessionCookieName,
  getAdminSessionCookieOptions,
  getSessionExpiryDate,
  type SessionTokenStatus,
  verifyAdminSessionTokenState,
} from "@/lib/auth/session"

export interface AuthenticatedAdminSession {
  admin: AdminIdentity
  sessionId: string
  expiresAt: Date
}

export interface AdminSessionState {
  status: SessionTokenStatus
  session: AuthenticatedAdminSession | null
}

async function getSessionTokenState() {
  const cookieStore = await cookies()
  const sessionToken = cookieStore.get(getAdminSessionCookieName())?.value

  return verifyAdminSessionTokenState(sessionToken)
}

export async function getCurrentAdminSessionState(): Promise<AdminSessionState> {
  const tokenState = await getSessionTokenState()

  if (tokenState.status !== "valid" || !tokenState.session) {
    return {
      status: tokenState.status,
      session: null,
    }
  }

  const adminSession = await prisma.adminSession.findUnique({
    where: {
      id: tokenState.session.sessionId,
    },
    select: {
      id: true,
      adminId: true,
      expiresAt: true,
      admin: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
        },
      },
    },
  })

  if (!adminSession) {
    return {
      status: "invalid",
      session: null,
    }
  }

  if (adminSession.adminId !== tokenState.session.adminId) {
    return {
      status: "invalid",
      session: null,
    }
  }

  if (adminSession.expiresAt.getTime() <= Date.now()) {
    await prisma.adminSession.deleteMany({
      where: {
        id: adminSession.id,
      },
    })
    return {
      status: "expired",
      session: null,
    }
  }

  return {
    status: "valid",
    session: {
      admin: adminSession.admin,
      sessionId: adminSession.id,
      expiresAt: adminSession.expiresAt,
    },
  }
}

export async function getCurrentAdminSession(): Promise<AuthenticatedAdminSession | null> {
  const sessionState = await getCurrentAdminSessionState()
  return sessionState.status === "valid" ? sessionState.session : null
}

export async function getCurrentAdmin() {
  const session = await getCurrentAdminSession()
  return session?.admin ?? null
}

export async function requireAdmin() {
  const sessionState = await getCurrentAdminSessionState()

  if (sessionState.status !== "valid" || !sessionState.session) {
    if (sessionState.status === "expired") {
      throw new ApiError("Session expired. Please sign in again.", 401)
    }

    throw new ApiError("Authentication required.", 401)
  }

  return sessionState.session.admin
}

export async function setAdminSession(admin: { id: string; email: string; name: string; role: AdminRole }) {
  const cookieStore = await cookies()
  const expiresAt = getSessionExpiryDate()
  const adminSession = await prisma.$transaction(async (tx) => {
    await tx.adminSession.deleteMany({
      where: {
        adminId: admin.id,
      },
    })

    return tx.adminSession.create({
      data: {
        adminId: admin.id,
        expiresAt,
      },
      select: {
        id: true,
        expiresAt: true,
      },
    })
  })
  const token = await createAdminSessionToken(admin, adminSession.id, adminSession.expiresAt)

  cookieStore.set(getAdminSessionCookieName(), token, getAdminSessionCookieOptions(adminSession.expiresAt))
}

const ROLE_RANK: Record<AdminRole, number> = {
  VIEWER: 1,
  CONTENT_MANAGER: 2,
  INVENTORY_MANAGER: 2,
  SUPER_ADMIN: 3,
}

export async function requireAdminRole(minimumRole: AdminRole) {
  const admin = await requireAdmin()

  if (ROLE_RANK[admin.role] < ROLE_RANK[minimumRole]) {
    throw new ApiError("You do not have permission to perform this action.", 403)
  }

  return admin
}

export async function clearAdminSession() {
  const cookieStore = await cookies()
  const tokenState = await getSessionTokenState()
  const tokenPayload = tokenState.status === "valid" ? tokenState.session : null

  if (tokenPayload?.sessionId) {
    await prisma.adminSession.deleteMany({
      where: {
        id: tokenPayload.sessionId,
      },
    })
  }

  const expiresAt = new Date(0)
  cookieStore.set(getAdminSessionCookieName(), "", {
    ...getAdminSessionCookieOptions(expiresAt),
    maxAge: 0,
    expires: expiresAt,
  })
}
