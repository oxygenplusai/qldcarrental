import type { Metadata } from "next"
import { connection } from "next/server"
import { notFound } from "next/navigation"
import { RentalsHierarchyPage } from "@/components/rentals-hierarchy-page"
import { getCategoryRentalsHref } from "@/lib/car-routes"
import { getFixedCarTypeBySlug } from "@/lib/car-types"
import { buildRentalsBreadcrumbItems } from "@/lib/seo/rentals-breadcrumbs"
import { getPublicCarsByHierarchy } from "@/lib/services/cars"
import { getLocationCityBySlugs } from "@/lib/services/locations"

export const revalidate = 300

interface RentalsCategoryPageProps {
  params: Promise<{
    state: string
    city: string
    category: string
  }>
}

export async function generateMetadata({ params }: RentalsCategoryPageProps): Promise<Metadata> {
  const { state, city, category } = await params
  const locationCity = await getLocationCityBySlugs(state, city)
  const carType = getFixedCarTypeBySlug(category)

  if (!locationCity || !carType) {
    return {}
  }

  if (locationCity.slug === "gold-coast" && carType.slug === "hatchback-cars") {
    return {
      title: "Hatchback Hire Gold Coast | Queensland Car Rental",
      description:
        "Small, easy-to-park hatchbacks for hire on the Gold Coast from $69/day, with insurance included and free delivery in the main areas.",
    }
  }

  if (locationCity.slug === "gold-coast" && carType.slug === "economy-cars") {
    return {
      title: "Economy Car & Scooter Hire Gold Coast | Queensland Car Rental",
      description:
        "Budget-friendly cars and scooters for hire on the Gold Coast. Scooters and Vespas from $40/day, cars from $69/day.",
    }
  }

  if (locationCity.slug === "gold-coast" && carType.slug === "luxury-cars") {
    return {
      title: "Luxury Car Hire Gold Coast | Queensland Car Rental",
      description:
        "Hire luxury and prestige cars on the Gold Coast: Mercedes-Benz, BMW, Range Rover, Porsche and more. Delivered to your hotel or Airbnb.",
    }
  }

  if (locationCity.slug === "brisbane" && carType.slug === "economy-cars") {
    return {
      title: "Economy Car & E-Scooter Hire Brisbane | Queensland Car Rental",
      description:
        "Affordable cars and e-scooters for hire in Brisbane, with delivery or pickup in the CBD and inner suburbs.",
    }
  }

  if (locationCity.slug === "brisbane" && carType.slug === "luxury-cars") {
    return {
      title: "Luxury Car Hire Brisbane | Queensland Car Rental",
      description:
        "Hire luxury and prestige cars in Brisbane, including Bentley, Mercedes-AMG and Lamborghini Urus. Brisbane Airport meet & greet available.",
    }
  }

  return {
    title: `${carType.label} in ${locationCity.name} | Queensland Car Rental`,
    description: `Explore ${carType.label.toLowerCase()} available in ${locationCity.name}, ${locationCity.state.name}.`,
  }
}

export default async function RentalsCategoryPage({ params }: RentalsCategoryPageProps) {
  await connection()

  const { state, city, category } = await params
  const locationCity = await getLocationCityBySlugs(state, city)
  const carType = getFixedCarTypeBySlug(category)

  if (!locationCity || !carType) {
    notFound()
  }

  const cars = await getPublicCarsByHierarchy({
    stateSlug: locationCity.state.slug,
    citySlug: locationCity.slug,
    categorySlug: carType.slug,
  })

  return (
    <RentalsHierarchyPage
      title={`${carType.label} in ${locationCity.name}`}
      description={`Explore our ${carType.label.toLowerCase()} available in ${locationCity.name}, ${locationCity.state.name}.`}
      breadcrumbs={buildRentalsBreadcrumbItems({
        stateName: locationCity.state.name,
        stateSlug: locationCity.state.slug,
        cityName: locationCity.name,
        citySlug: locationCity.slug,
        categoryName: carType.label,
        categorySlug: carType.slug,
      })}
      currentPath={getCategoryRentalsHref(locationCity.state.slug, locationCity.slug, carType.slug)}
      cars={cars}
    />
  )
}
