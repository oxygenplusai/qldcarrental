import type { Metadata } from "next"
import type { CarStructuredData } from "@/lib/services/cars"
import { sanitizePlainText } from "@/lib/sanitize"
import { buildSocialMetadata } from "@/lib/seo/metadata"

function deriveModelName(brand: string, name: string) {
  const safeBrand = sanitizePlainText(brand)
  const safeName = sanitizePlainText(name)
  const brandPrefix = `${safeBrand.toLowerCase()} `

  if (safeName.toLowerCase().startsWith(brandPrefix)) {
    return safeName.slice(safeBrand.length).trim()
  }

  return safeName
}

function buildVehicleLabel(car: CarStructuredData) {
  const safeBrand = sanitizePlainText(car.brand)
  const safeModel = deriveModelName(car.brand, car.name)
  const parts = [car.year ? String(car.year) : null, safeBrand, safeModel].filter(
    (part): part is string => Boolean(part && part.trim())
  )

  return parts.join(" ")
}

export function buildCarDetailMetadata(car: CarStructuredData): Metadata {
  const safeCity = sanitizePlainText(car.cityName)
  const safeCategory = sanitizePlainText(car.category).toLowerCase()
  const vehicleLabel = buildVehicleLabel(car)
  const title = `Rent a ${vehicleLabel} in ${safeCity}`
  const description = `Looking for a ${safeCategory} rental in ${safeCity}? Book this ${vehicleLabel} starting at AUD ${car.pricePerDay}/day. Instant confirmation available.`

  return {
    title,
    description,
    ...buildSocialMetadata({
      title,
      description,
      path: car.detailHref,
      image: car.image,
    }),
  }
}
