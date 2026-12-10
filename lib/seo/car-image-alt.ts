import { sanitizePlainText } from "@/lib/sanitize"

interface CarImageAltInput {
  brand: string
  name: string
  cityName: string
  viewIndex?: number
}

function deriveModelName(brand: string, name: string) {
  const safeBrand = sanitizePlainText(brand)
  const safeName = sanitizePlainText(name)
  const brandPrefix = `${safeBrand.toLowerCase()} `

  if (safeName.toLowerCase().startsWith(brandPrefix)) {
    return safeName.slice(safeBrand.length).trim()
  }

  return safeName
}

export function buildCarImageAltText({ brand, name, cityName, viewIndex }: CarImageAltInput) {
  const safeBrand = sanitizePlainText(brand)
  const safeCity = sanitizePlainText(cityName)
  const modelName = deriveModelName(brand, name)
  const vehicleName = modelName ? `${safeBrand} ${modelName}` : sanitizePlainText(name)
  const baseText = `Rental ${vehicleName} in ${safeCity}, Australia`

  if (!viewIndex || viewIndex <= 1) {
    return baseText
  }

  return `${baseText} - view ${viewIndex}`
}
