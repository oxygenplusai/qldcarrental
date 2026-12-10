const MEDIA_PATH_PREFIXES = ["/media/", "/uploads/"]

function shouldResolveAgainstBase(url: string) {
  return MEDIA_PATH_PREFIXES.some((prefix) => url.startsWith(prefix))
}

export function resolveMediaUrl(url: string) {
  if (!url || !shouldResolveAgainstBase(url)) {
    return url
  }

  const mediaBase =
    process.env.NEXT_PUBLIC_MEDIA_BASE_URL ??
    process.env.NEXT_PUBLIC_SITE_URL ??
    ""

  if (!mediaBase) {
    return url
  }

  try {
    return new URL(url, mediaBase).toString()
  } catch {
    return url
  }
}

