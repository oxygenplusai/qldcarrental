import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight, Building2, Home, MapPin, Phone, Plane } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { ReadyToHitRoadCta } from "@/components/ready-to-hit-road-cta"
import {
  getAllLocationEntries,
  getLocationHref,
  LOCATION_PHONE_HREF,
  LOCATION_PHONE_LABEL,
  locationFaqs,
  locationRegionCards,
} from "@/lib/locations"
import { buildLocationsHubJsonLd, serializeLocationsJsonLd } from "@/lib/seo/locations-json-ld"
import { HeroPicture } from "@/components/hero-picture"
import { DEFAULT_HERO_IMAGE } from "@/lib/site-defaults"
import { buildSocialMetadata } from "@/lib/seo/metadata"

const LOCATIONS_TITLE = "Car Hire Locations in Queensland | Queensland Car Rental"
const LOCATIONS_META_DESCRIPTION =
  "Explore car hire locations across the Gold Coast, Brisbane and Queensland, including airports, CBD areas and local pickup points."
const LOCATIONS_DESCRIPTION =
  "Explore car hire locations across the Gold Coast, Brisbane and Queensland, including airports, CBD areas and local pickup points."

export const metadata: Metadata = {
  title: {
    absolute: LOCATIONS_TITLE,
  },
  description: LOCATIONS_META_DESCRIPTION,
  ...buildSocialMetadata({
    title: LOCATIONS_TITLE,
    description: LOCATIONS_META_DESCRIPTION,
    path: "/locations",
    image: DEFAULT_HERO_IMAGE,
  }),
}

const typeLabels = {
  city: "City",
  suburb: "Suburb",
  airport: "Airport",
}

const typeIcons = {
  city: Building2,
  suburb: Home,
  airport: Plane,
}

const visibleLocationRegionSlugs = new Set([
  "gold-coast",
  "brisbane",
  "sunshine-coast",
  "cairns",
  "townsville",
  "toowoomba",
])

export default function LocationsPage() {
  const allLocations = getAllLocationEntries()
  const visibleRegionCards = locationRegionCards.filter((region) => visibleLocationRegionSlugs.has(region.slug))
  const locationsByRegion = visibleRegionCards
    .map((region) => {
      const locations = allLocations
        .filter((location) => location.regionSlug === region.slug)
        .sort((a, b) => {
          const typeOrder = { city: 0, airport: 1, suburb: 2 }
          return typeOrder[a.type] - typeOrder[b.type] || a.displayName.localeCompare(b.displayName)
        })

      return {
        ...region,
        locations,
      }
    })
    .filter((region) => region.locations.length > 0)
  const pageSchema = buildLocationsHubJsonLd(locationFaqs)

  return (
    <main className="min-h-screen bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeLocationsJsonLd(pageSchema) }}
      />
      <Header />

      <section className="relative isolate overflow-hidden bg-car-dark py-20 text-white sm:py-24 lg:py-32">
        <HeroPicture
          image={DEFAULT_HERO_IMAGE}
          alt="Hire car parked on the Gold Coast Esplanade for Queensland car rental locations"
        />
        <div className="absolute inset-0 bg-linear-to-r from-car-darker via-car-darker/85 to-car-red/55" />

        <div className="container relative z-10 mx-auto px-4">
          <div className="max-w-4xl">
            <span className="inline-flex rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-sm font-semibold uppercase tracking-[0.24em] text-white/80">
              Queensland pickup points
            </span>
            <h1 className="mt-6 text-4xl font-black uppercase leading-[0.95] tracking-tight text-white sm:text-5xl lg:text-7xl">
              Car Hire Locations Across Queensland
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-white/82 sm:text-xl">
              Choose convenient pickup points across the Gold Coast and Brisbane, plus other
              Queensland locations where service is available on request.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Button asChild className="h-12 rounded-xl bg-car-red px-8 font-bold text-white hover:bg-car-red/90">
                <Link href="/car-rentals">Browse Our Fleet</Link>
              </Button>
              <Button
                asChild
                variant="outline"
                className="h-12 rounded-xl border-white/30 bg-white px-8 font-bold text-car-dark hover:bg-white/90 hover:text-car-red"
              >
                <a href={LOCATION_PHONE_HREF}>
                  <Phone className="h-4 w-4" />
                  {LOCATION_PHONE_LABEL}
                </a>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section className="py-14 sm:py-16 lg:py-20">
        <div className="container mx-auto px-4">
          <div className="mb-8 max-w-2xl">
            <span className="text-sm font-bold uppercase tracking-[0.22em] text-car-red">Popular regions</span>
            <h2 className="mt-2 text-3xl font-black text-gray-950 sm:text-4xl">Popular pickup areas</h2>
            <p className="mt-3 text-gray-600">
              Start with the Gold Coast or Brisbane region, then choose the most convenient suburb, airport, or local pickup point.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {visibleRegionCards.map((region) => {
              const pickupPointCount = allLocations.filter((location) => location.regionSlug === region.slug).length

              return (
                <Link
                  key={region.slug}
                  href={getLocationHref(region.featuredLocationSlug)}
                  className="group rounded-3xl border border-gray-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-car-red/30 hover:shadow-xl"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-car-red/10 text-car-red">
                      <MapPin className="h-5 w-5" />
                    </div>
                    <ArrowRight className="mt-2 h-5 w-5 text-gray-300 transition group-hover:translate-x-1 group-hover:text-car-red" />
                  </div>
                  <h3 className="mt-5 text-xl font-black text-gray-950">Car hire {region.name}</h3>
                  <p className="mt-3 text-sm leading-6 text-gray-600">
                    {region.description}
                    {region.slug !== "gold-coast" && region.slug !== "brisbane"
                      ? " Service is available on request."
                      : ""}
                  </p>
                  <p className="mt-5 text-sm font-semibold text-car-red">{pickupPointCount} pickup points</p>
                </Link>
              )
            })}
          </div>
        </div>
      </section>

      <section className="bg-gray-50 py-14 sm:py-16 lg:py-20">
        <div className="container mx-auto px-4">
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="text-sm font-bold uppercase tracking-[0.22em] text-car-red">Location directory</span>
              <h2 className="mt-2 text-3xl font-black text-gray-950 sm:text-4xl">Browse pickup points by region</h2>
            </div>
            <p className="max-w-md text-sm leading-6 text-gray-600">
              Pickup points are grouped by region so city, airport and suburb pages stay easy to find.
            </p>
          </div>

          <div className="space-y-8">
            {locationsByRegion.map((region) => (
              <section key={region.slug} aria-labelledby={`region-${region.slug}`}>
                <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <h3 id={`region-${region.slug}`} className="text-2xl font-black text-gray-950">
                      {region.name}
                    </h3>
                  </div>
                  <span className="text-sm font-bold text-car-red">
                    {region.locations.length} pickup {region.locations.length === 1 ? "point" : "points"}
                  </span>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {region.locations.map((location) => {
                    const Icon = typeIcons[location.type]

                    return (
                      <Link
                        key={location.slug}
                        href={getLocationHref(location.slug)}
                        className="group flex items-center gap-3 rounded-2xl border border-gray-200 bg-white p-4 transition hover:border-car-red/30 hover:shadow-md"
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-gray-500 transition group-hover:bg-car-red/10 group-hover:text-car-red">
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className="min-w-0">
                          <h3 className="block truncate font-bold text-gray-950">
                            Car hire {location.displayName}
                          </h3>
                          <span className="text-xs uppercase tracking-[0.18em] text-gray-400">
                            {typeLabels[location.type]}
                          </span>
                        </span>
                      </Link>
                    )
                  })}
                </div>
              </section>
            ))}
          </div>
        </div>
      </section>

      <section className="py-14 sm:py-16 lg:py-20">
        <div className="container mx-auto px-4">
          <div className="mx-auto mb-8 max-w-2xl text-center">
            <span className="text-sm font-bold uppercase tracking-[0.22em] text-car-red">Location FAQ</span>
            <h2 className="mt-2 text-3xl font-black text-gray-950 sm:text-4xl">Pickup questions answered</h2>
          </div>

          <div className="mx-auto grid max-w-5xl gap-4 md:grid-cols-2">
            {locationFaqs.map((faq) => (
              <article key={faq.question} className="rounded-3xl border border-gray-200 bg-white p-6 shadow-sm">
                <h3 className="text-lg font-black text-gray-950">{faq.question}</h3>
                <p className="mt-3 text-sm leading-7 text-gray-600">{faq.answer}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <ReadyToHitRoadCta />

      <Footer />
    </main>
  )
}
