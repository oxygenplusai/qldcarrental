import { resolveSiteOrigin } from "@/lib/seo/site-origin"

export const CANONICAL_PATH_HEADER = "x-canonical-path"

function normalizePathname(pathname: string | null) {
  if (!pathname) {
    return "/"
  }

  let normalizedPathname = pathname

  try {
    normalizedPathname = new URL(pathname, resolveSiteOrigin()).pathname
  } catch {
    normalizedPathname = pathname.split("?")[0]?.split("#")[0] || "/"
  }

  if (!normalizedPathname.startsWith("/")) {
    normalizedPathname = `/${normalizedPathname}`
  }

  if (normalizedPathname !== "/") {
    normalizedPathname = normalizedPathname.replace(/\/+$/, "")
  }

  return normalizedPathname
}

export function buildCanonicalUrl(pathname: string | null) {
  return new URL(normalizePathname(pathname), resolveSiteOrigin()).toString()
}
