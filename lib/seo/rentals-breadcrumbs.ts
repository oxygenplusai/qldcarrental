import {
  getCategoryRentalsHref,
  getCityRentalsHref,
  getRentalsHref,
  getStateRentalsHref,
} from "@/lib/car-routes"
import { sanitizePlainText } from "@/lib/sanitize"

export interface BreadcrumbItemData {
  label: string
  href?: string
}

interface RentalsBreadcrumbInput {
  stateName?: string | null
  stateSlug?: string | null
  cityName?: string | null
  citySlug?: string | null
  categoryName?: string | null
  categorySlug?: string | null
  currentName?: string | null
}

export function buildRentalsBreadcrumbItems(input: RentalsBreadcrumbInput = {}): BreadcrumbItemData[] {
  const items: BreadcrumbItemData[] = [
    {
      label: "Home",
      href: "/",
    },
    {
      label: "Australia",
      href: getRentalsHref(),
    },
  ]

  if (input.stateName && input.stateSlug) {
    items.push({
      label: sanitizePlainText(input.stateName),
      href: getStateRentalsHref(input.stateSlug),
    })
  }

  if (input.cityName && input.citySlug && input.stateSlug) {
    items.push({
      label: sanitizePlainText(input.cityName),
      href: getCityRentalsHref(input.stateSlug, input.citySlug),
    })
  }

  if (input.categoryName && input.categorySlug && input.stateSlug && input.citySlug) {
    items.push({
      label: sanitizePlainText(input.categoryName),
      href: getCategoryRentalsHref(input.stateSlug, input.citySlug, input.categorySlug),
    })
  }

  if (input.currentName) {
    items.push({
      label: sanitizePlainText(input.currentName),
    })
  }

  return items
}
