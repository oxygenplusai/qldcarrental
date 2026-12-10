import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import {
  ADMIN_API_READ_RATE_LIMIT_POLICY,
  ADMIN_API_UPLOAD_RATE_LIMIT_POLICY,
  ADMIN_API_WRITE_RATE_LIMIT_POLICY,
  consumeRateLimit,
  getClientIpFromForwardedFor,
  LOGIN_RATE_LIMIT_POLICY,
} from "@/lib/auth/rate-limit"
import {
  getAdminSessionCookieName,
  getClearedAdminSessionCookieOptions,
  verifyAdminSessionTokenState,
} from "@/lib/auth/session"
import { isCsrfProtectedMethod, isTrustedAdminMutationRequest } from "@/lib/auth/csrf"
import { CANONICAL_PATH_HEADER } from "@/lib/seo/canonical"
import { getLocationBySlug } from "@/lib/locations"

const PUBLIC_ADMIN_PATHS = new Set(["/admin/login", "/api/admin/login", "/api/admin/logout"])
const MAINTENANCE_BYPASS_PATHS = new Set(["/api/stripe/webhook"])
const CANONICAL_HOSTNAME = "qldcarhire.com.au"
const WWW_HOSTNAME = "www.qldcarhire.com.au"

function normalizePathname(pathname: string) {
  return pathname.replace(/\/+$/, "") || "/"
}

function maintenanceResponse(request: NextRequest, pathname: string) {
  if (process.env.MAINTENANCE_MODE?.trim().toLowerCase() !== "true") {
    return null
  }

  if (MAINTENANCE_BYPASS_PATHS.has(pathname)) {
    return null
  }

  const username = process.env.MAINTENANCE_USERNAME?.trim()
  const password = process.env.MAINTENANCE_PASSWORD

  if (!username || !password) {
    return new NextResponse("Website maintenance is in progress.", {
      status: 503,
      headers: maintenanceHeaders(),
    })
  }

  const credentials = parseBasicAuthorization(request.headers.get("authorization"))

  if (
    credentials &&
    constantTimeEqual(credentials.username, username) &&
    constantTimeEqual(credentials.password, password)
  ) {
    return null
  }

  return new NextResponse("Authentication required.", {
    status: 401,
    headers: {
      ...maintenanceHeaders(),
      "WWW-Authenticate": 'Basic realm="Website maintenance", charset="UTF-8"',
    },
  })
}

function parseBasicAuthorization(value: string | null) {
  if (!value?.startsWith("Basic ")) {
    return null
  }

  try {
    const decoded = atob(value.slice(6).trim())
    const separatorIndex = decoded.indexOf(":")

    if (separatorIndex < 1) {
      return null
    }

    return {
      username: decoded.slice(0, separatorIndex),
      password: decoded.slice(separatorIndex + 1),
    }
  } catch {
    return null
  }
}

function constantTimeEqual(left: string, right: string) {
  const leftBytes = new TextEncoder().encode(left)
  const rightBytes = new TextEncoder().encode(right)
  const length = Math.max(leftBytes.length, rightBytes.length)
  let difference = leftBytes.length ^ rightBytes.length

  for (let index = 0; index < length; index += 1) {
    difference |= (leftBytes[index] ?? 0) ^ (rightBytes[index] ?? 0)
  }

  return difference === 0
}

function maintenanceHeaders() {
  return {
    "Cache-Control": "no-store, max-age=0",
    "X-Robots-Tag": "noindex, nofollow, noarchive",
  }
}

function isAdminApiPath(pathname: string) {
  return pathname.startsWith("/api/admin")
}

function isUploadAdminRequest(pathname: string, method: string) {
  if (method !== "POST" && method !== "PUT") {
    return false
  }

  return (
    pathname === "/api/admin/media" ||
    pathname === "/api/admin/cars" ||
    pathname.startsWith("/api/admin/cars/") ||
    pathname === "/api/admin/posts" ||
    pathname.startsWith("/api/admin/posts/") ||
    pathname === "/api/admin/filter-options"
  )
}

function getAdminApiRateLimitScope(pathname: string, method: string) {
  if (pathname === "/api/admin/login" && method === "POST") {
    return {
      scope: "admin-login",
      policy: LOGIN_RATE_LIMIT_POLICY,
      message: "Too many login attempts. Please try again later.",
    }
  }

  if (isUploadAdminRequest(pathname, method)) {
    return {
      scope: "admin-upload",
      policy: ADMIN_API_UPLOAD_RATE_LIMIT_POLICY,
      message: "Too many upload attempts. Please wait before trying again.",
    }
  }

  if (method === "GET" || method === "HEAD") {
    return {
      scope: "admin-api-read",
      policy: ADMIN_API_READ_RATE_LIMIT_POLICY,
      message: "Too many admin requests. Please slow down and try again shortly.",
    }
  }

  return {
    scope: "admin-api-write",
    policy: ADMIN_API_WRITE_RATE_LIMIT_POLICY,
    message: "Too many admin changes. Please wait before trying again.",
  }
}

function rateLimitedResponse(message: string, retryAfterSeconds: number) {
  return NextResponse.json(
    { error: message },
    {
      status: 429,
      headers: {
        "Retry-After": String(retryAfterSeconds),
      },
    }
  )
}

function forbiddenApiResponse(message: string) {
  return NextResponse.json({ error: message }, { status: 403 })
}

function unauthenticatedApiResponse(message: string, shouldClearCookie: boolean) {
  const response = NextResponse.json({ error: message }, { status: 401 })

  if (shouldClearCookie) {
    response.cookies.set(getAdminSessionCookieName(), "", getClearedAdminSessionCookieOptions())
  }

  return response
}

function unauthenticatedPageResponse(
  request: NextRequest,
  pathname: string,
  reason?: "expired" | "invalid",
  shouldClearCookie = false
) {
  const loginUrl = new URL("/admin/login", request.url)
  loginUrl.searchParams.set("redirectTo", pathname)

  if (reason) {
    loginUrl.searchParams.set("reason", reason)
  }

  const response = NextResponse.redirect(loginUrl)

  if (shouldClearCookie) {
    response.cookies.set(getAdminSessionCookieName(), "", getClearedAdminSessionCookieOptions())
  }

  return response
}

function nextWithCanonicalHeader(request: NextRequest) {
  const requestHeaders = new Headers(request.headers)
  requestHeaders.set(CANONICAL_PATH_HEADER, request.nextUrl.pathname)

  if (process.env.MAINTENANCE_MODE?.trim().toLowerCase() === "true") {
    requestHeaders.delete("authorization")
  }

  return NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  })
}

function getCanonicalLocationRedirectUrl(request: NextRequest) {
  const { pathname } = request.nextUrl
  const singleSegmentMatch = pathname.match(/^\/([^/]+)\/?$/)

  if (!singleSegmentMatch) {
    return null
  }

  const requestedSlug = singleSegmentMatch[1] ?? ""
  const normalizedSlug = requestedSlug.toLowerCase()
  const location = getLocationBySlug(normalizedSlug)

  if (!location) {
    return null
  }

  const canonicalPathname = `/${location.slug}`

  if (pathname === canonicalPathname) {
    return null
  }

  const redirectUrl = new URL(request.url)
  redirectUrl.pathname = canonicalPathname
  return redirectUrl
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const normalizedPathname = normalizePathname(pathname)
  const hostname = request.nextUrl.hostname.toLowerCase()

  if (hostname === WWW_HOSTNAME) {
    const redirectUrl = new URL(request.url)
    redirectUrl.protocol = "https:"
    redirectUrl.hostname = CANONICAL_HOSTNAME
    return NextResponse.redirect(redirectUrl, 301)
  }

  const canonicalLocationRedirectUrl = getCanonicalLocationRedirectUrl(request)

  if (canonicalLocationRedirectUrl) {
    return NextResponse.redirect(canonicalLocationRedirectUrl, 308)
  }

  const maintenance = maintenanceResponse(request, normalizedPathname)

  if (maintenance) {
    return maintenance
  }

  if (isAdminApiPath(normalizedPathname)) {
    if (isCsrfProtectedMethod(request.method) && !isTrustedAdminMutationRequest(request)) {
      return forbiddenApiResponse("Cross-site admin requests are not allowed.")
    }

    const ip = getClientIpFromForwardedFor(request.headers.get("x-forwarded-for"))
    const rateLimitConfig = getAdminApiRateLimitScope(normalizedPathname, request.method)
    const rateLimit = consumeRateLimit(rateLimitConfig.scope, ip, rateLimitConfig.policy)

    if (!rateLimit.allowed) {
      return rateLimitedResponse(rateLimitConfig.message, rateLimit.retryAfterSeconds)
    }
  }

  if (PUBLIC_ADMIN_PATHS.has(normalizedPathname)) {
    return nextWithCanonicalHeader(request)
  }

  if (!normalizedPathname.startsWith("/admin") && !normalizedPathname.startsWith("/api/admin")) {
    return nextWithCanonicalHeader(request)
  }

  const sessionToken = request.cookies.get(getAdminSessionCookieName())?.value

  if (!sessionToken) {
    if (normalizedPathname.startsWith("/api/admin")) {
      return unauthenticatedApiResponse("Authentication required.", false)
    }

    return unauthenticatedPageResponse(request, pathname)
  }

  const session = await verifyAdminSessionTokenState(sessionToken)

  if (session.status !== "valid") {
    if (normalizedPathname.startsWith("/api/admin")) {
      return unauthenticatedApiResponse(
        session.status === "expired" ? "Session expired. Please sign in again." : "Authentication required.",
        true
      )
    }

    return unauthenticatedPageResponse(
      request,
      pathname,
      session.status === "expired" ? "expired" : "invalid",
      true
    )
  }

  return nextWithCanonicalHeader(request)
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|robots.txt|sitemap.xml|media/|uploads/).*)",
  ],
}
