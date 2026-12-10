import type { CarStructuredData } from "@/lib/services/cars"
import { sanitizeLongFormText, sanitizePlainText } from "@/lib/sanitize"
import { resolveSiteOrigin } from "@/lib/seo/site-origin"

type JsonLdValue = string | number | boolean | JsonLdObject | JsonLdValue[]

interface JsonLdObject {
  [key: string]: JsonLdValue | undefined
}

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

function resolveAbsoluteUrl(value: string | undefined) {
  if (!value) {
    return undefined
  }

  try {
    return new URL(value, resolveSiteOrigin()).toString()
  } catch {
    return undefined
  }
}

export function buildCarJsonLd(car: CarStructuredData): JsonLdObject {
  const safeBrand = sanitizePlainText(car.brand)
  const safeName = sanitizePlainText(car.name)
  const safeCategory = sanitizePlainText(car.category)
  const safeCity = sanitizePlainText(car.cityName)
  const safeState = sanitizePlainText(car.stateName)
  const safeDescription = car.description ? sanitizeLongFormText(car.description) : undefined
  const safeEngineSize = car.engineSize ? sanitizePlainText(car.engineSize) : undefined
  const safeFuelType = car.fuelType ? sanitizePlainText(car.fuelType) : undefined
  const detailUrl = resolveAbsoluteUrl(car.detailHref)
  const imageUrl = resolveAbsoluteUrl(car.image)

  return {
    "@context": "https://schema.org",
    "@type": "Car",
    name: safeName,
    description: safeDescription,
    url: detailUrl,
    image: imageUrl,
    brand: {
      "@type": "Brand",
      name: safeBrand,
    },
    model: safeName,
    vehicleModelDate: car.year ? String(car.year) : undefined,
    bodyType: safeCategory,
    vehicleConfiguration: safeCategory,
    vehicleEngine: safeEngineSize
      ? {
          "@type": "EngineSpecification",
          engineDisplacement: safeEngineSize,
        }
      : undefined,
    fuelType: safeFuelType,
    seatingCapacity: car.seatingCapacity,
    offers: {
      "@type": "Offer",
      price: car.pricePerDay,
      priceCurrency: "AUD",
      availability: "https://schema.org/InStock",
      url: detailUrl,
    },
    areaServed: {
      "@type": "City",
      name: safeCity,
      containedInPlace: {
        "@type": "AdministrativeArea",
        name: safeState,
      },
    },
    potentialAction: {
      "@type": "RentAction",
      name: `Rent ${safeName} in ${safeCity}`,
      target: detailUrl,
      object: {
        "@type": "Car",
        name: safeName,
      },
    },
    mainEntityOfPage: detailUrl
      ? {
          "@type": "WebPage",
          "@id": detailUrl,
        }
      : undefined,
    additionalProperty: [
      {
        "@type": "PropertyValue",
        name: "Rental category",
        value: safeCategory,
      },
    ],
    itemCondition: "https://schema.org/UsedCondition",
    identifier: car.slug,
    address: {
      "@type": "PostalAddress",
      addressLocality: safeCity,
      addressRegion: safeState,
      addressCountry: "AU",
    },
  }
}

export function serializeJsonLd(schema: JsonLdObject) {
  const compactedSchema = compactJsonLd(schema)

  return JSON.stringify(compactedSchema)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029")
}
