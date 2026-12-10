const DEFAULT_SITE_ORIGIN = "https://qldcarhire.com.au"

export function resolveSiteOrigin() {
  const candidate =
    process.env.NEXT_PUBLIC_SITE_URL ??
    process.env.SITE_URL ??
    process.env.APP_URL ??
    DEFAULT_SITE_ORIGIN

  try {
    return new URL(candidate)
  } catch {
    return new URL(DEFAULT_SITE_ORIGIN)
  }
}
