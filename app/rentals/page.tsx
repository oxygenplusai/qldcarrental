import { connection } from "next/server"
import { RentalsHierarchyPage } from "@/components/rentals-hierarchy-page"
import { buildRentalsBreadcrumbItems } from "@/lib/seo/rentals-breadcrumbs"
import { getRentalsHref } from "@/lib/car-routes"
import { getPublicCars } from "@/lib/services/cars"

export const revalidate = 300

export default async function RentalsAustraliaPage() {
  await connection()

  const cars = await getPublicCars()

  return (
    <RentalsHierarchyPage
      title="Australia Car Rentals"
      description="Explore our full Australian rental fleet with transparent pricing, premium vehicles, and local support."
      breadcrumbs={buildRentalsBreadcrumbItems()}
      currentPath={getRentalsHref()}
      cars={cars}
    />
  )
}
