import type { Metadata } from "next"
import { connection } from "next/server"
import { notFound } from "next/navigation"
import { RentalsHierarchyPage } from "@/components/rentals-hierarchy-page"
import { buildRentalsBreadcrumbItems } from "@/lib/seo/rentals-breadcrumbs"
import { getCityRentalsHref } from "@/lib/car-routes"
import { getPublicCarsByHierarchy } from "@/lib/services/cars"
import { getLocationCityBySlugs } from "@/lib/services/locations"

export const revalidate = 300

interface RentalsCityPageProps {
  params: Promise<{
    state: string
    city: string
  }>
}

export async function generateMetadata({ params }: RentalsCityPageProps): Promise<Metadata> {
  const { state, city } = await params
  const locationCity = await getLocationCityBySlugs(state, city)

  if (!locationCity) {
    return {}
  }

  if (locationCity.slug === "gold-coast") {
    return {
      title: "Gold Coast Car Rental Fleet | Queensland Car Rental",
      description:
        "Hire cars, SUVs, luxury cars and scooters on the Gold Coast from $69/day. Free delivery to Surfers Paradise, Broadbeach, Southport, Burleigh and Coolangatta.",
    }
  }

  if (locationCity.slug === "brisbane") {
    return {
      title: "Brisbane Car Rental Fleet | Queensland Car Rental",
      description:
        "Hire cars, SUVs, luxury cars and e-scooters in Brisbane. Delivery or pickup in the CBD and inner suburbs, and Brisbane Airport meet & greet.",
    }
  }

  return {
    title: `${locationCity.name} Car Rental Fleet | Queensland Car Rental`,
    description: `Browse available rental vehicles in ${locationCity.name}, ${locationCity.state.name}.`,
  }
}

export default async function RentalsCityPage({ params }: RentalsCityPageProps) {
  await connection()

  const { state, city } = await params
  const locationCity = await getLocationCityBySlugs(state, city)

  if (!locationCity) {
    notFound()
  }

  const cars = await getPublicCarsByHierarchy({
    stateSlug: locationCity.state.slug,
    citySlug: locationCity.slug,
  })

  return (
    <RentalsHierarchyPage
      title={`${locationCity.name} Car Rentals`}
      description={`Discover our rental fleet in ${locationCity.name}, ${locationCity.state.name}, with flexible options for city drives and longer stays.`}
      breadcrumbs={buildRentalsBreadcrumbItems({
        stateName: locationCity.state.name,
        stateSlug: locationCity.state.slug,
        cityName: locationCity.name,
        citySlug: locationCity.slug,
      })}
      currentPath={getCityRentalsHref(locationCity.state.slug, locationCity.slug)}
      cars={cars}
    />
  )
}
