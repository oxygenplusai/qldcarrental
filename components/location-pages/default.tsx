import Link from "next/link"
import {
  ArrowRight,
  Car,
  CheckCircle2,
  Clock,
  MapPin,
  ShieldCheck,
  Star,
} from "lucide-react"
import { Footer } from "@/components/footer"
import { Header } from "@/components/header"
import { HeroPicture } from "@/components/hero-picture"
import { LocationInventoryGrid } from "@/components/location-inventory-grid"
import { ReadyToHitRoadCta } from "@/components/ready-to-hit-road-cta"
import { Button } from "@/components/ui/button"
import type { LocationAddress, LocationPageConfig } from "@/lib/locations"
import {
  getLocationHref,
  getNearbyLocations,
} from "@/lib/locations"
import { buildLocationPageJsonLd, serializeLocationPageJsonLd } from "@/lib/seo/location-page-json-ld"
import { getPublicCarsByCitySlugs } from "@/lib/services/cars"
import type { CarCardData } from "@/lib/types"

interface DefaultLocationPageProps {
  location: LocationPageConfig
}

const trustItems = [
  {
    title: "Transparent pricing",
    description: "No hidden fees before pickup",
    icon: ShieldCheck,
  },
  {
    title: "Local pickup support",
    description: "Clear instructions before arrival",
    icon: MapPin,
  },
  {
    title: "Flexible fleet",
    description: "Economy, SUV, sedan, luxury",
    icon: Car,
  },
  {
    title: "Fast response",
    description: "Booking help by phone",
    icon: Clock,
  },
]

function formatAddress(address: LocationAddress) {
  return [
    address.streetAddress,
    address.addressLocality,
    address.addressRegion,
    address.postalCode,
    address.addressCountry,
  ]
    .filter(Boolean)
    .join(", ")
}

async function getLocationInventory(location: LocationPageConfig): Promise<CarCardData[]> {
  try {
    return await getPublicCarsByCitySlugs(location.inventoryCitySlugs, 36)
  } catch (error) {
    console.error(`Failed to load inventory for ${location.slug}.`, error)
    return []
  }
}

export async function DefaultLocationPage({ location }: DefaultLocationPageProps) {
  const nearbyLocations = getNearbyLocations(location)
  const pageSchema = buildLocationPageJsonLd(location)
  const locationCars = await getLocationInventory(location)
  const address = formatAddress(location.address)

  return (
    <div className="min-h-screen bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeLocationPageJsonLd(pageSchema) }}
      />
      <Header />

      <section className="bg-white">
        <div className="relative min-h-[56vh] w-full overflow-hidden md:min-h-[66vh] lg:min-h-[90vh]">
          <HeroPicture
            image={location.heroImage}
            alt={`Hire car ready for car hire ${location.displayName}`}
          />
          <div className="absolute inset-0 bg-linear-to-r from-car-darker/45 via-car-darker/20 to-car-darker/35" />
          <div className="absolute inset-x-0 top-0 h-40 bg-linear-to-b from-car-darker/30 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-40 bg-linear-to-t from-car-darker/35 to-transparent" />

          <div className="container relative z-10 mx-auto flex min-h-[56vh] flex-col justify-center px-4 py-10 md:min-h-[66vh] lg:min-h-[90vh]">
            <div className="mx-auto grid w-full max-w-4xl gap-8 text-center">
              <div>
                <div className="flex flex-wrap justify-center gap-3">
                  {location.airportCode ? (
                    <span className="inline-flex rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm font-bold text-white">
                      Airport code: {location.airportCode}
                    </span>
                  ) : null}
                </div>
                <h1 className="mt-5 text-4xl font-black uppercase leading-[0.95] tracking-tight text-white drop-shadow-[0_4px_14px_rgba(0,0,0,0.75)] sm:text-5xl lg:text-6xl">
                  {location.h1 ?? `Car Hire ${location.displayName}`}
                </h1>
                <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-white/90 drop-shadow-[0_2px_10px_rgba(0,0,0,0.7)] sm:text-lg">
                  Book car hire {location.displayName} with local pickup guidance, transparent pricing, and vehicles
                  suited to Queensland city, airport, beach, and regional travel.
                </p>
              </div>

            </div>
          </div>
        </div>
      </section>

      <section className="bg-gray-50 py-14 sm:py-16 lg:py-20">
        <div className="container mx-auto px-4">
          <div className="mb-8 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div className="max-w-3xl">
              <span className="text-sm font-bold uppercase tracking-[0.22em] text-car-red">
                Location inventory
              </span>
              <h2 className="mt-2 text-3xl font-black text-gray-950 sm:text-4xl">
                Available cars for hire in {location.displayName}
              </h2>
            </div>
          </div>
          <LocationInventoryGrid cars={locationCars} locationName={location.displayName} />
        </div>
      </section>

      {location.regionSlug === "brisbane" ? (
        <section className="border-y border-gray-100 bg-white py-8">
          <div className="container mx-auto px-4">
            <h2 className="text-2xl font-black text-gray-950 sm:text-3xl">
              Browse popular Brisbane vehicles
            </h2>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ["Brisbane car hire fleet", "/rentals/queensland/brisbane"],
                ["Economy cars in Brisbane", "/rentals/queensland/brisbane/economy-cars"],
                ["Luxury cars in Brisbane", "/rentals/queensland/brisbane/luxury-cars"],
                ["Hatchback cars in Brisbane", "/rentals/queensland/brisbane/hatchback-cars"],
                ["SUV cars in Brisbane", "/rentals/queensland/brisbane/suv-cars"],
                ["Sedan cars in Brisbane", "/rentals/queensland/brisbane/sedan-cars"],
              ].map(([label, href]) => (
                <Link
                  key={href}
                  href={href}
                  className="rounded-2xl border border-gray-200 bg-white p-4 font-bold text-gray-950 transition hover:border-car-red/30 hover:text-car-red"
                >
                  {label}
                </Link>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section className="border-y border-gray-100 bg-white py-6">
        <div className="container mx-auto grid gap-4 px-4 sm:grid-cols-2 lg:grid-cols-4">
          {trustItems.map((item) => (
            <div key={item.title} className="flex items-center gap-3 rounded-2xl border border-gray-100 bg-gray-50 p-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-car-red/10 text-car-red">
                <item.icon className="h-5 w-5" />
              </span>
              <span>
                <span className="block font-black text-gray-950">{item.title}</span>
                <span className="text-sm text-gray-500">{item.description}</span>
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="py-14 sm:py-16 lg:py-20">
        <div className="container mx-auto px-4">
          <article className="mx-auto max-w-5xl rounded-[2rem] border border-gray-200 bg-white p-6 shadow-sm sm:p-8 lg:p-10">
            <span className="text-sm font-bold uppercase tracking-[0.22em] text-car-red">Local guide</span>
            <h2 className="mt-2 text-3xl font-black text-gray-950 sm:text-4xl">
              Why hire with us in {location.displayName}
            </h2>
            <div className="mt-6 space-y-5 whitespace-pre-line text-base leading-8 text-gray-600">
              {location.introText}
            </div>
          </article>
        </div>
      </section>

      <section className="bg-gray-50 py-14 sm:py-16 lg:py-20">
        <div className="container mx-auto px-4">
          <div className="mb-8 max-w-3xl">
            <span className="text-sm font-bold uppercase tracking-[0.22em] text-car-red">Top drives</span>
            <h2 className="mt-2 text-3xl font-black text-gray-950 sm:text-4xl">
              Popular routes from {location.displayName}
            </h2>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {location.topDrives.slice(0, 5).map((drive) => (
              <article
                key={drive.title}
                className="group rounded-[2rem] border border-gray-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-car-red/30 hover:shadow-xl"
              >
                <span className="text-xs font-bold uppercase tracking-[0.2em] text-car-red">Drive time</span>
                <p className="mt-1 text-sm font-bold text-gray-500">{drive.distance}</p>
                <h3 className="mt-5 text-xl font-black text-gray-950">{drive.title}</h3>
                <p className="mt-3 text-sm leading-7 text-gray-600">{drive.description}</p>
                {drive.blogHref ? (
                  <Link href={drive.blogHref} className="mt-5 inline-flex items-center text-sm font-bold text-car-red">
                    Read route guide
                    <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                  </Link>
                ) : null}
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="py-14 sm:py-16 lg:py-20">
        <div className="container mx-auto grid gap-8 px-4 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="rounded-[2rem] bg-car-dark p-6 text-white shadow-xl sm:p-8">
            <span className="text-sm font-bold uppercase tracking-[0.22em] text-white/60">Pickup details</span>
            <h2 className="mt-2 text-3xl font-black">{location.pickupDetails.heading}</h2>
            <p className="mt-4 leading-7 text-white/72">{location.pickupDetails.meetingPoint}</p>
            <dl className="mt-7 grid gap-4">
              {[
                ["Address", address],
                ["Hours", location.pickupDetails.hours],
                ["After-hours", location.pickupDetails.afterHours],
                ["Delivery radius", location.pickupDetails.deliveryRadius],
              ].map(([label, value]) => (
                <div key={label} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <dt className="text-xs font-bold uppercase tracking-[0.18em] text-white/45">{label}</dt>
                  <dd className="mt-1 text-sm leading-6 text-white/85">{value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="rounded-[2rem] border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
            <span className="text-sm font-bold uppercase tracking-[0.22em] text-car-red">Best car choice</span>
            <h2 className="mt-2 text-3xl font-black text-gray-950">{location.bestCarSection.heading}</h2>
            <p className="mt-4 leading-7 text-gray-600">{location.bestCarSection.description}</p>
            <ul className="mt-6 grid gap-4">
              {location.bestCarSection.items.map((item) => (
                <li key={item.title} className="rounded-2xl border border-gray-100 bg-gray-50/70 p-4">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-car-red" />
                    <h3 className="text-sm font-black text-gray-950">{item.title}</h3>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="bg-gray-50 py-14 sm:py-16 lg:py-20">
        <div className="container mx-auto grid gap-10 px-4 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <span className="text-sm font-bold uppercase tracking-[0.22em] text-car-red">Local tips</span>
            <h2 className="mt-2 text-3xl font-black text-gray-950 sm:text-4xl">
              Before you book in {location.displayName}
            </h2>
          </div>
          <div className="rounded-[2rem] bg-white p-6 text-base leading-8 text-gray-600 shadow-sm sm:p-8">
            <div className="whitespace-pre-line">{location.localTips}</div>
          </div>
        </div>
      </section>

      <section className="py-14 sm:py-16 lg:py-20">
        <div className="container mx-auto px-4">
          <div className="mx-auto mb-8 max-w-2xl text-center">
            <span className="text-sm font-bold uppercase tracking-[0.22em] text-car-red">FAQ</span>
            <h2 className="mt-2 text-3xl font-black text-gray-950 sm:text-4xl">
              Car hire {location.displayName} questions
            </h2>
          </div>
          <div className="mx-auto grid max-w-5xl gap-4 md:grid-cols-2">
            {location.faqs.map((faq) => (
              <article key={faq.question} className="rounded-[1.5rem] border border-gray-200 bg-white p-6 shadow-sm">
                <h3 className="text-lg font-black text-gray-950">{faq.question}</h3>
                <p className="mt-3 text-sm leading-7 text-gray-600">{faq.answer}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-car-dark py-14 sm:py-16 lg:py-20">
        <div className="container mx-auto px-4">
          <div className="mx-auto mb-8 max-w-2xl text-center">
            <span className="text-sm font-bold uppercase tracking-[0.22em] text-white/55">Reviews</span>
            <h2 className="mt-2 text-3xl font-black text-white sm:text-4xl">What customers say</h2>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {location.reviews.slice(0, 6).map((review) => (
              <article key={`${review.name}-${review.context}`} className="rounded-[2rem] border border-white/10 bg-white/8 p-6 text-white">
                <div className="flex gap-1 text-car-red">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star key={star} className="h-4 w-4 fill-current" />
                  ))}
                </div>
                <p className="mt-4 text-sm leading-7 text-white/72">&ldquo;{review.quote}&rdquo;</p>
                <p className="mt-5 font-black text-white">{review.name}</p>
                <p className="text-xs uppercase tracking-[0.18em] text-white/40">{review.context}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-gray-50 py-14 sm:py-16 lg:py-20">
        <div className="container mx-auto px-4">
          <div className="mb-8 max-w-2xl">
            <span className="text-sm font-bold uppercase tracking-[0.22em] text-car-red">Nearby locations</span>
            <h2 className="mt-2 text-3xl font-black text-gray-950">More Queensland pickup points</h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {nearbyLocations.map((nearbyLocation) => (
              <Link
                key={nearbyLocation.slug}
                href={getLocationHref(nearbyLocation.slug)}
                className="group flex min-h-14 items-center justify-between rounded-2xl border border-gray-200 bg-white p-4 font-bold text-gray-950 transition hover:border-car-red/30 hover:text-car-red hover:shadow-md"
              >
                Car hire {nearbyLocation.displayName}
                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <ReadyToHitRoadCta />

      <Footer />
    </div>
  )
}
