import type { Metadata } from "next"
import { connection } from "next/server"
import { notFound, permanentRedirect } from "next/navigation"
import { CarDetailPageContent } from "@/components/car-detail-page"
import { buildCarJsonLd, serializeJsonLd } from "@/lib/seo/car-json-ld"
import { buildCarDetailMetadata } from "@/lib/seo/car-meta"
import { getCarDetailHrefBySlug, getCarBySlug, getCarStructuredDataBySlug } from "@/lib/services/cars"

export const revalidate = 300

interface RentalCarDetailPageProps {
  params: Promise<{
    state: string
    city: string
    category: string
    slug: string
  }>
}

export async function generateMetadata({ params }: RentalCarDetailPageProps): Promise<Metadata> {
  const { slug } = await params
  const car = await getCarStructuredDataBySlug(slug)

  if (!car) {
    return {}
  }

  return buildCarDetailMetadata(car)
}

export default async function RentalCarDetailPage({ params }: RentalCarDetailPageProps) {
  await connection()

  const { state, city, category, slug } = await params
  const [car, structuredCar] = await Promise.all([
    getCarBySlug(slug),
    getCarStructuredDataBySlug(slug),
  ])

  if (!car) {
    notFound()
  }

  const canonicalHref = car.detailHref || (await getCarDetailHrefBySlug(slug))

  if (!canonicalHref) {
    notFound()
  }

  if (state !== car.stateSlug || city !== car.citySlug || category !== car.categorySlug) {
    permanentRedirect(canonicalHref)
  }

  const schema = structuredCar ? buildCarJsonLd(structuredCar) : null

  return (
    <>
      {schema ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }}
        />
      ) : null}
      <CarDetailPageContent slug={slug} />
    </>
  )
}
