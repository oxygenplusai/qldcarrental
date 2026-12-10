import type { NextRequest } from "next/server"

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"])

function normalizeOrigin(origin: string) {
  try {
    const url = new URL(origin)
    return `${url.protocol}//${url.host}`
  } catch {
    return null
  }
}

function getRequestOrigin(request: NextRequest) {
  const forwardedProto = request.headers.get("x-forwarded-proto")
  const forwardedHost = request.headers.get("x-forwarded-host")
  const host = forwardedHost ?? request.headers.get("host")
  const protocol = forwardedProto ?? request.nextUrl.protocol.replace(/:$/, "")

  if (!host || !protocol) {
    return null
  }

  return normalizeOrigin(`${protocol}://${host}`)
}

function hasTrustedFetchSite(fetchSite: string | null) {
  if (!fetchSite) {
    return true
  }

  return fetchSite === "same-origin" || fetchSite === "same-site" || fetchSite === "none"
}

export function isCsrfProtectedMethod(method: string) {
  return !SAFE_METHODS.has(method.toUpperCase())
}

export function isTrustedAdminMutationRequest(request: NextRequest) {
  if (!isCsrfProtectedMethod(request.method)) {
    return true
  }

  if (!hasTrustedFetchSite(request.headers.get("sec-fetch-site"))) {
    return false
  }

  const requestOrigin = getRequestOrigin(request)

  if (!requestOrigin) {
    return false
  }

  const originHeader = request.headers.get("origin")

  if (originHeader) {
    return normalizeOrigin(originHeader) === requestOrigin
  }

  const refererHeader = request.headers.get("referer")

  if (refererHeader) {
    const refererOrigin = normalizeOrigin(refererHeader)
    return refererOrigin === requestOrigin
  }

  return false
}
