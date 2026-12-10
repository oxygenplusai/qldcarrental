import { locationPages } from "@/lib/locations"

const RESERVED_CAR_SLUGS = new Set([
  "about",
  "admin",
  "api",
  "blog",
  "car-rentals",
  "contact",
  "favicon.ico",
  "locations",
  "rentals",
  "robots.txt",
  "sitemap.xml",
  ...locationPages.map((location) => location.slug),
])

export function getRentalsHref() {
  return "/rentals"
}

export function getStateRentalsHref(stateSlug: string) {
  return `/rentals/${stateSlug}`
}

export function getCityRentalsHref(stateSlug: string, citySlug: string) {
  return `/rentals/${stateSlug}/${citySlug}`
}

export function getCategoryRentalsHref(stateSlug: string, citySlug: string, categorySlug: string) {
  return `/rentals/${stateSlug}/${citySlug}/${categorySlug}`
}

interface CarDetailRouteParams {
  slug: string
  stateSlug: string
  citySlug: string
  categorySlug: string
}

export function getCarDetailHref(route: CarDetailRouteParams) {
  return `${getCategoryRentalsHref(route.stateSlug, route.citySlug, route.categorySlug)}/${route.slug}`
}

export function isReservedCarSlug(slug: string) {
  return RESERVED_CAR_SLUGS.has(slug.trim().toLowerCase())
}
