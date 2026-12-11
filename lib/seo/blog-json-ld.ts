import type { BlogPostDetailData } from "@/lib/types"
import { sanitizeLongFormText, sanitizePlainText } from "@/lib/sanitize"
import { resolveSiteOrigin } from "@/lib/seo/site-origin"

type JsonLdValue = string | number | boolean | JsonLdObject | JsonLdValue[]

interface JsonLdObject {
  [key: string]: JsonLdValue | undefined
}

const DEFAULT_SITE_BRAND_NAME = "Queensland Car Rental"

function compactJsonLd(value: JsonLdValue | undefined): JsonLdValue | undefined {
  if (Array.isArray(value)) {
    const compactedArray = value
      .map((item) => compactJsonLd(item))
      .filter((item): item is JsonLdValue => item !== undefined)

    return compactedArray.length > 0 ? compactedArray : undefined
  }

  if (value && typeof value === "object") {
    const compactedEntries = Object.entries(value).flatMap(([key, nestedValue]) => {
      const compactedValue = compactJsonLd(nestedValue)
      return compactedValue === undefined ? [] : [[key, compactedValue] as const]
    })

    return compactedEntries.length > 0 ? Object.fromEntries(compactedEntries) : undefined
  }

  if (value === "" || value === null) {
    return undefined
  }

  return value
}

function resolveSiteName() {
  return sanitizePlainText(
    process.env.NEXT_PUBLIC_SITE_NAME ??
      process.env.SITE_NAME ??
      process.env.BLOG_PUBLISHER_NAME ??
      DEFAULT_SITE_BRAND_NAME
  )
}

function resolveAuthorName() {
  return sanitizePlainText(process.env.BLOG_AUTHOR_NAME ?? process.env.ADMIN_NAME ?? resolveSiteName())
}

function resolveAbsoluteUrl(value: string) {
  try {
    return new URL(value, resolveSiteOrigin()).toString()
  } catch {
    return undefined
  }
}

export function buildBlogPostingJsonLd(post: BlogPostDetailData): JsonLdObject {
  const pageUrl = resolveAbsoluteUrl(`/blog/${post.slug}`)
  const imageUrl = resolveAbsoluteUrl(post.featuredImageUrl)
  const publisherName = resolveSiteName()
  const authorName = resolveAuthorName()
  const authorType =
    process.env.BLOG_AUTHOR_NAME || process.env.ADMIN_NAME ? "Person" : "Organization"

  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: sanitizePlainText(post.title),
    description: sanitizePlainText(post.excerpt),
    image: imageUrl,
    author: {
      "@type": authorType,
      name: authorName,
    },
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    mainEntityOfPage: pageUrl
      ? {
          "@type": "WebPage",
          "@id": pageUrl,
        }
      : undefined,
    publisher: {
      "@type": "Organization",
      "@id": "https://qldcarhire.com.au/#business",
      name: publisherName,
    },
    articleBody: sanitizeLongFormText(post.content),
  }
}

export function serializeBlogJsonLd(schema: JsonLdObject) {
  const compactedSchema = compactJsonLd(schema)

  return JSON.stringify(compactedSchema)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029")
}
