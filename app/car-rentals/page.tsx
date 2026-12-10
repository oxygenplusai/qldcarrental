import type { Metadata } from "next"
import { connection } from "next/server"
import { promotions } from "@/lib/data"
import { FIXED_CAR_TYPES } from "@/lib/car-types"
import { CarRentalsPageClient } from "@/components/car-rentals-page-client"
import { buildFacetedListingMetadata } from "@/lib/seo/faceted-navigation"
import { buildPageJsonLd, serializePageJsonLd } from "@/lib/seo/page-json-ld"
import { getPublicCarsCatalogData } from "@/lib/services/cars"

export const revalidate = 300

const CAR_RENTALS_PAGE_DESCRIPTION =
  "Browse rental cars across our Queensland fleet. Compare premium, SUV, hatchback, sedan, and luxury vehicles with transparent pricing."

interface CarRentalsPageMetadataProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export async function generateMetadata({
  searchParams,
}: CarRentalsPageMetadataProps): Promise<Metadata> {
  const resolvedSearchParams = await searchParams

  return buildFacetedListingMetadata({
    pathname: "/car-rentals",
    title: "Car Rentals",
    description: CAR_RENTALS_PAGE_DESCRIPTION,
    searchParams: resolvedSearchParams,
  })
}

export default async function CarRentalsPage() {
  await connection()

  let initialData: Awaited<ReturnType<typeof getPublicCarsCatalogData>> = {
    cars: [],
    brandOptions: [],
    carTypes: FIXED_CAR_TYPES.map(({ slug, label, icon }) => ({ slug, label, icon })),
    priceBounds: { min: 0, max: 2500 },
    locationStates: [],
  }

  try {
    initialData = await getPublicCarsCatalogData()
  } catch (error) {
    console.error("Failed to load rental catalog data.", error)
  }

  const pageSchema = buildPageJsonLd({
    name: "Car Rentals",
    path: "/car-rentals",
    description: CAR_RENTALS_PAGE_DESCRIPTION,
  })

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializePageJsonLd(pageSchema) }}
      />
      <CarRentalsPageClient initialData={initialData} promotions={promotions} />
    </>
  )
}
