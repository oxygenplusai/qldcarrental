import bcrypt from "bcrypt"
import { handleApiError, jsonError } from "@/lib/api"
import { setAdminSession } from "@/lib/auth/admin"
import { prisma } from "@/lib/prisma"
import { getSecurityRequestContext, logSecurityEvent } from "@/lib/security-events"
import { adminLoginSchema } from "@/lib/validation/auth"

export const runtime = "nodejs"

function getLoginErrorMessage(error: unknown) {
  if (error instanceof Error) {
    if (error.message.includes("ADMIN_SESSION_SECRET")) {
      return "Admin authentication is not configured on the server."
    }

    if (
      error.message.includes("DATABASE_URL") ||
      error.message.includes("DB_HOST") ||
      error.message.includes("DB_USER") ||
      error.message.includes("DB_NAME") ||
      error.message.includes("DB_PORT")
    ) {
      return "The database connection is not configured on the server."
    }

    if (
      error.message.includes("Access denied") ||
      error.message.includes("pool timeout") ||
      error.message.includes("ECONNREFUSED") ||
      error.message.includes("connect ETIMEDOUT")
    ) {
      return "The server cannot connect to the database right now."
    }
  }

  return "Unable to sign in."
}

export async function POST(request: Request) {
  try {
    if (!process.env.ADMIN_SESSION_SECRET) {
      logSecurityEvent({
        event: "admin_login_configuration_error",
        level: "error",
        request: await getSecurityRequestContext(request),
        details: {
          reason: "missing_session_secret",
        },
      })
      return jsonError("Admin authentication is not configured on the server.", 500)
    }

    const body = await request.json()
    const input = adminLoginSchema.parse(body)
    const requestContext = await getSecurityRequestContext(request)

    const admin = await prisma.admin.findUnique({
      where: {
        email: input.email,
      },
    })

    if (!admin) {
      logSecurityEvent({
        event: "admin_login_failed",
        level: "warn",
        actor: {
          email: input.email,
        },
        request: requestContext,
        details: {
          reason: "unknown_email",
        },
      })
      return jsonError("Invalid email or password.", 401)
    }

    const isPasswordValid = await bcrypt.compare(input.password, admin.passwordHash)

    if (!isPasswordValid) {
      logSecurityEvent({
        event: "admin_login_failed",
        level: "warn",
        actor: {
          adminId: admin.id,
          email: admin.email,
        },
        request: requestContext,
        details: {
          reason: "invalid_password",
        },
      })
      return jsonError("Invalid email or password.", 401)
    }

    await setAdminSession({
      id: admin.id,
      email: admin.email,
      name: admin.name,
      role: admin.role,
    })

    logSecurityEvent({
      event: "admin_login_succeeded",
      actor: {
        adminId: admin.id,
        email: admin.email,
      },
      request: requestContext,
    })

    return Response.json({
      success: true,
      admin: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
    })
  } catch (error) {
    logSecurityEvent({
      event: "admin_login_error",
      level: "error",
      request: await getSecurityRequestContext(request),
      details: {
        errorType: error instanceof Error ? error.name : "unknown",
      },
    })
    return handleApiError(error, getLoginErrorMessage(error))
  }
}
