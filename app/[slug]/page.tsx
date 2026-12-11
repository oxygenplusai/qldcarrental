import type { Metadata } from "next"
import { connection } from "next/server"
import { notFound, permanentRedirect } from "next/navigation"
import { renderLocationPage } from "@/components/location-pages"
import { getLocationBySlug, getLocationHref } from "@/lib/locations"
import { buildSocialMetadata } from "@/lib/seo/metadata"
import { getCarDetailHrefBySlug } from "@/lib/services/cars"

export const revalidate = 300

interface RootSlugPageProps {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: RootSlugPageProps): Promise<Metadata> {
  const { slug } = await params
  const location = getLocationBySlug(slug)

  if (!location) {
    return {}
  }

  const title = location.seoTitle ?? `Car Hire ${location.displayName} | QLD Car Rental`
  const description =
    location.seoDescription ??
    `Car hire ${location.displayName} with QLD Car Rental. Compare economy cars, sedans, SUVs and luxury rentals with local pickup guidance and transparent pricing.`

  return {
    title: {
      absolute: title,
    },
    description,
    ...buildSocialMetadata({
      title,
      description,
      path: getLocationHref(location.slug),
      image: location.heroImage,
    }),
  }
}

export default async function RootSlugPage({ params }: RootSlugPageProps) {
  await connection()

  const { slug } = await params
  const location = getLocationBySlug(slug)

  if (location) {
    return renderLocationPage(location.slug, location)
  }

  const detailHref = await getCarDetailHrefBySlug(slug)

  if (!detailHref) {
    notFound()
  }

  permanentRedirect(detailHref)
}
