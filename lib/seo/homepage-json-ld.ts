import { sanitizePlainText } from "@/lib/sanitize"
import { resolveSiteOrigin } from "@/lib/seo/site-origin"
import { DEFAULT_HERO_IMAGE } from "@/lib/site-defaults"

type JsonLdValue = string | number | boolean | JsonLdObject | JsonLdValue[]

interface JsonLdObject {
  [key: string]: JsonLdValue | undefined
}

const DEFAULT_BUSINESS_NAME = "Queensland Car Rental"
const DEFAULT_ALTERNATE_NAME = "QLD Car Rental"
const DEFAULT_PHONE = "+611800753227"
const DEFAULT_EMAIL = "sales@qldcarhire.com.au"
const DEFAULT_STREET_ADDRESS = "5 Wrights Place"
const DEFAULT_LOCALITY = "Arundel"
const DEFAULT_REGION = "QLD"
const DEFAULT_POSTAL_CODE = "4214"
const DEFAULT_COUNTRY = "AU"
const DEFAULT_LATITUDE = -27.9332612
const DEFAULT_LONGITUDE = 153.3817919
const DEFAULT_FACEBOOK_URL = "https://www.facebook.com/qldcarhire"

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

function envValue(key: string, fallback: string) {
  return sanitizePlainText(process.env[key] ?? fallback)
}

function envNumber(key: string, fallback: number) {
  const parsed = Number(process.env[key])
  return Number.isFinite(parsed) ? parsed : fallback
}

function absoluteUrl(path: string) {
  return new URL(path, resolveSiteOrigin()).toString()
}

export function buildHomepageGraphJsonLd(options: { imageUrl?: string | null } = {}): JsonLdObject {
  const siteUrl = absoluteUrl("/")
  const businessId = absoluteUrl("/#business")
  const websiteId = absoluteUrl("/#website")
  const logoUrl = absoluteUrl(process.env.NEXT_PUBLIC_SITE_LOGO_PATH ?? "/logo.svg")
  const businessImageUrl = absoluteUrl(
    options.imageUrl ?? process.env.NEXT_PUBLIC_LOCAL_BUSINESS_IMAGE_PATH ?? DEFAULT_HERO_IMAGE
  )
  const businessName = envValue("NEXT_PUBLIC_SITE_NAME", DEFAULT_BUSINESS_NAME)
  const alternateName = envValue("NEXT_PUBLIC_ALTERNATE_SITE_NAME", DEFAULT_ALTERNATE_NAME)
  const phone = envValue("NEXT_PUBLIC_CONTACT_PHONE", DEFAULT_PHONE)
  const email = envValue("NEXT_PUBLIC_CONTACT_EMAIL", DEFAULT_EMAIL)
  const streetAddress = envValue("NEXT_PUBLIC_BUSINESS_STREET_ADDRESS", DEFAULT_STREET_ADDRESS)
  const addressLocality = envValue("NEXT_PUBLIC_BUSINESS_LOCALITY", DEFAULT_LOCALITY)
  const addressRegion = envValue("NEXT_PUBLIC_BUSINESS_REGION", DEFAULT_REGION)
  const postalCode = envValue("NEXT_PUBLIC_BUSINESS_POSTAL_CODE", DEFAULT_POSTAL_CODE)
  const addressCountry = envValue("NEXT_PUBLIC_BUSINESS_COUNTRY", DEFAULT_COUNTRY)
  const latitude = envNumber("NEXT_PUBLIC_BUSINESS_LATITUDE", DEFAULT_LATITUDE)
  const longitude = envNumber("NEXT_PUBLIC_BUSINESS_LONGITUDE", DEFAULT_LONGITUDE)
  const address: JsonLdObject = {
    "@type": "PostalAddress",
    streetAddress,
    addressLocality,
    addressRegion,
    postalCode,
    addressCountry,
  }
  const geo: JsonLdObject = {
    "@type": "GeoCoordinates",
    latitude,
    longitude,
  }
  const openingHoursSpecification: JsonLdObject[] = [
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
      opens: "09:00",
      closes: "20:00",
    },
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: "Sunday",
      opens: "10:00",
      closes: "20:00",
    },
  ]

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "AutoRental",
        "@id": businessId,
        name: businessName,
        alternateName,
        url: siteUrl,
        logo: logoUrl,
        image: businessImageUrl,
        description:
          "Car hire on the Gold Coast and in Brisbane from $69/day: 70+ vehicles from scooters to prestige cars, free delivery in the main Gold Coast areas, monthly hire and rent to own.",
        telephone: phone,
        email,
        priceRange: "From $69/day",
        address,
        geo,
        hasMap: "https://maps.google.com/?cid=12084294931375114971",
        areaServed: [
          {
            "@type": "City",
            name: "Gold Coast",
          },
          {
            "@type": "City",
            name: "Brisbane",
          },
        ],
        openingHoursSpecification,
        makesOffer: {
          "@type": "Offer",
          name: "Car hire from $69 per day",
          priceSpecification: {
            "@type": "UnitPriceSpecification",
            price: 69,
            priceCurrency: "AUD",
            unitText: "DAY",
          },
        },
        sameAs: [
          envValue("NEXT_PUBLIC_FACEBOOK_URL", DEFAULT_FACEBOOK_URL),
          "https://www.instagram.com/qldcarhire",
          "https://www.tiktok.com/@qldcarhire",
          "https://maps.google.com/?cid=12084294931375114971",
        ],
      },
      {
        "@type": "WebSite",
        "@id": websiteId,
        url: siteUrl,
        name: businessName,
        alternateName,
        inLanguage: "en-AU",
        publisher: {
          "@id": businessId,
        },
      },
    ],
  }
}

export function serializeHomepageJsonLd(schema: JsonLdObject) {
  const compactedSchema = compactJsonLd(schema)

  return JSON.stringify(compactedSchema)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029")
}
