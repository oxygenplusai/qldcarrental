import type { Metadata } from "next"
import { connection } from "next/server"
import { notFound } from "next/navigation"
import { RentalsHierarchyPage } from "@/components/rentals-hierarchy-page"
import { buildRentalsBreadcrumbItems } from "@/lib/seo/rentals-breadcrumbs"
import { getStateRentalsHref } from "@/lib/car-routes"
import { getPublicCarsByHierarchy } from "@/lib/services/cars"
import { getLocationStateBySlug } from "@/lib/services/locations"

export const revalidate = 300

interface RentalsStatePageProps {
  params: Promise<{
    state: string
  }>
}

export async function generateMetadata({ params }: RentalsStatePageProps): Promise<Metadata> {
  const { state } = await params
  const locationState = await getLocationStateBySlug(state)

  if (!locationState) {
    return {}
  }

  const title =
    locationState.slug === "queensland"
      ? "Queensland Car Rental Fleet | Queensland Car Rental"
      : `${locationState.name} Car Rental Fleet | Queensland Car Rental`
  const description =
    locationState.slug === "queensland"
      ? "Browse 70+ hire vehicles across the Gold Coast and Brisbane: hatchbacks, SUVs, 7-seaters, luxury cars and scooters. From $69/day."
      : `Browse available rental vehicles across ${locationState.name} with transparent pricing and flexible pickup options.`

  return { title, description }
}

export default async function RentalsStatePage({ params }: RentalsStatePageProps) {
  await connection()

  const { state } = await params
  const locationState = await getLocationStateBySlug(state)

  if (!locationState) {
    notFound()
  }

  const cars = await getPublicCarsByHierarchy({
    stateSlug: locationState.slug,
  })

  return (
    <RentalsHierarchyPage
      title={`${locationState.name} Car Rentals`}
      description={`Browse our available rental vehicles across ${locationState.name}, with options for every trip and budget.`}
      breadcrumbs={buildRentalsBreadcrumbItems({
        stateName: locationState.name,
        stateSlug: locationState.slug,
      })}
      currentPath={getStateRentalsHref(locationState.slug)}
      cars={cars}
    />
  )
}
