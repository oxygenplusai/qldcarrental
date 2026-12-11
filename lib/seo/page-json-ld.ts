import { sanitizePlainText } from "@/lib/sanitize"
import { resolveSiteOrigin } from "@/lib/seo/site-origin"

type PageJsonLdType = "WebPage" | "AboutPage" | "ContactPage"
type JsonLdValue = string | number | boolean | JsonLdObject | JsonLdValue[]

interface JsonLdObject {
  [key: string]: JsonLdValue | undefined
}

interface PageJsonLdInput {
  type?: PageJsonLdType
  name: string
  path: string
  description: string
  contact?: {
    email?: string
    phone?: string
  }
}

const DEFAULT_SITE_NAME = "Queensland Car Rental"
const CONTACT_LOCATIONS: JsonLdObject[] = [
  {
    "@type": "Place",
    name: "Arundel Pickup Location",
    address: {
      "@type": "PostalAddress",
      streetAddress: "5 Wrights Place",
      addressLocality: "Arundel",
      addressRegion: "QLD",
      postalCode: "4214",
      addressCountry: "AU",
    },
  },
  {
    "@type": "Place",
    name: "Broadbeach Pickup Location",
    address: {
      "@type": "PostalAddress",
      streetAddress: "90 Surf Parade",
      addressLocality: "Broadbeach",
      addressRegion: "QLD",
      postalCode: "4218",
      addressCountry: "AU",
    },
  },
]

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
  return sanitizePlainText(process.env.NEXT_PUBLIC_SITE_NAME ?? process.env.SITE_NAME ?? DEFAULT_SITE_NAME)
}

function resolveAbsoluteUrl(path: string) {
  try {
    return new URL(path, resolveSiteOrigin()).toString()
  } catch {
    return resolveSiteOrigin().toString()
  }
}

export function buildPageJsonLd({
  type = "WebPage",
  name,
  path,
  description,
  contact,
}: PageJsonLdInput): JsonLdObject {
  const siteName = resolveSiteName()
  const safePhone = contact?.phone ? sanitizePlainText(contact.phone) : undefined
  const safeEmail = contact?.email ? sanitizePlainText(contact.email) : undefined

  return {
    "@context": "https://schema.org",
    "@type": type,
    name: sanitizePlainText(name),
    url: resolveAbsoluteUrl(path),
    description: sanitizePlainText(description),
    isPartOf: {
      "@type": "WebSite",
      name: siteName,
      url: resolveSiteOrigin().toString(),
    },
    mainEntity:
      type === "ContactPage"
        ? {
            "@type": "LocalBusiness",
            name: siteName,
            url: resolveSiteOrigin().toString(),
            email: safeEmail,
            telephone: safePhone,
            areaServed: {
              "@type": "Place",
              name: "Gold Coast, Queensland, Australia",
            },
            address: CONTACT_LOCATIONS[0].address,
            location: CONTACT_LOCATIONS,
            contactPoint:
              safeEmail || safePhone
                ? {
                    "@type": "ContactPoint",
                    contactType: "customer support",
                    email: safeEmail,
                    telephone: safePhone,
                    areaServed: "AU",
                    availableLanguage: "English",
                  }
                : undefined,
          }
        : undefined,
  }
}

export function serializePageJsonLd(schema: JsonLdObject) {
  const compactedSchema = compactJsonLd(schema)

  return JSON.stringify(compactedSchema)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029")
}
