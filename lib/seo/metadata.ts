import type { Metadata } from "next"
import { DEFAULT_HERO_IMAGE } from "@/lib/site-defaults"
import { buildCanonicalUrl } from "@/lib/seo/canonical"
import { resolveSiteOrigin } from "@/lib/seo/site-origin"

export const SITE_NAME = "QLD Car Rental"
export const DEFAULT_PAGE_TITLE = "Car Hire Gold Coast & Brisbane from $69/day | Queensland Car Rental"
export const DEFAULT_PAGE_DESCRIPTION =
  "Car hire on the Gold Coast and in Brisbane from $69/day. 70+ vehicles, free delivery in the main Gold Coast areas, no airport queues. Call 1800 753 227."

export function appendSiteName(title: string) {
  return title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`
}

export function resolveAbsoluteUrl(pathOrUrl: string) {
  try {
    return new URL(pathOrUrl, resolveSiteOrigin()).toString()
  } catch {
    return new URL("/", resolveSiteOrigin()).toString()
  }
}

export function buildSocialMetadata(input: {
  title: string
  description: string
  path: string
  image?: string | null
  type?: "website" | "article"
}): Pick<Metadata, "openGraph" | "twitter"> {
  const title = appendSiteName(input.title)
  const description = input.description
  const imageUrl = resolveAbsoluteUrl(input.image || DEFAULT_HERO_IMAGE)
  const pageUrl = buildCanonicalUrl(input.path)

  return {
    openGraph: {
      siteName: SITE_NAME,
      type: input.type ?? "website",
      locale: "en_AU",
      url: pageUrl,
      title,
      description,
      images: [
        {
          url: imageUrl,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl],
    },
  }
}
