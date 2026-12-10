import type { ReactNode } from "react"
import Link from "next/link"
import { Car, CheckCircle2, Clock3, MapPin, Ticket } from "lucide-react"
import { Footer } from "@/components/footer"
import { FAQAccordion } from "@/components/faq-accordion"
import { Header } from "@/components/header"
import { HeroPicture } from "@/components/hero-picture"
import { LocationInventoryGrid } from "@/components/location-inventory-grid"
import { Button } from "@/components/ui/button"
import { surfersParadiseContent } from "@/lib/location-pages/content"
import type { LocationPageConfig } from "@/lib/locations"
import { buildLocationPageJsonLd, serializeLocationPageJsonLd } from "@/lib/seo/location-page-json-ld"
import { getPublicCarsByCitySlugs } from "@/lib/services/cars"
import type { CarCardData } from "@/lib/types"

interface SurfersParadisePageProps {
  location: LocationPageConfig
}

async function getLocationInventory(location: LocationPageConfig): Promise<CarCardData[]> {
  try {
    return await getPublicCarsByCitySlugs(location.inventoryCitySlugs, 36)
  } catch (error) {
    console.error(`Failed to load inventory for ${location.slug}.`, error)
    return []
  }
}

function ContentCard({
  children,
  className = "",
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div className={`rounded-[2rem] border border-gray-200 bg-white p-6 shadow-sm sm:p-8 ${className}`}>
      {children}
    </div>
  )
}

export async function SurfersParadisePage({ location }: SurfersParadisePageProps) {
  const pageSchema = buildLocationPageJsonLd(location)
  const locationCars = await getLocationInventory(location)
  const faqs = surfersParadiseContent.faqs.map((faq, index) => ({
    id: String(index + 1),
    ...faq,
  }))

  return (
    <div className="min-h-screen bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeLocationPageJsonLd(pageSchema) }}
      />
      <Header />

      <section className="bg-white">
        <div className="relative min-h-[64vh] w-full overflow-hidden lg:min-h-[90vh]">
          <HeroPicture image={location.heroImage} alt="Car hire Surfers Paradise for theme parks and Gold Coast beaches" />
          <div className="absolute inset-0 bg-linear-to-r from-car-darker/80 via-car-darker/50 to-car-red/40" />
          <div className="absolute inset-x-0 bottom-0 h-40 bg-linear-to-t from-car-darker/35 to-transparent" />

          <div className="container relative z-10 mx-auto flex min-h-[64vh] flex-col justify-center px-4 py-16 lg:min-h-[90vh]">
            <div className="max-w-4xl text-white">
              <h1 className="mt-6 max-w-4xl text-4xl font-black uppercase leading-[0.95] tracking-tight drop-shadow-[0_4px_14px_rgba(0,0,0,0.75)] sm:text-5xl lg:text-7xl">
                Car Hire Surfers Paradise
              </h1>
              <div className="mt-7 max-w-3xl space-y-5 text-base leading-8 text-white/90 drop-shadow-[0_2px_10px_rgba(0,0,0,0.7)] sm:text-lg">
                {surfersParadiseContent.heroIntro.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <Button asChild className="h-12 rounded-xl bg-car-red px-8 font-bold text-white hover:bg-car-red/90">
                  <a href="#surfers-paradise-fleet">View cars</a>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="h-12 rounded-xl border-white/30 bg-white px-8 font-bold text-car-dark hover:bg-white/90 hover:text-car-red"
                >
                  <a href="tel:+611800753227">Call +61 1800753227</a>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="surfers-paradise-fleet" className="bg-gray-50 py-14 sm:py-16 lg:py-20">
        <div className="container mx-auto px-4">
          <div className="mb-8 max-w-3xl">
            <h2 className="text-3xl font-black text-gray-950 sm:text-4xl">
              Available cars for hire in Surfers Paradise
            </h2>
          </div>
          <LocationInventoryGrid cars={locationCars} locationName="Surfers Paradise" />
        </div>
      </section>

      <section className="py-14 sm:py-16 lg:py-20">
        <div className="container mx-auto px-4">
          <div className="mb-8 lg:w-[80%]">
            <h2 className="text-3xl font-black leading-tight text-gray-950 sm:text-4xl">
              Getting to Theme Parks from Surfers Paradise
            </h2>
            <p className="mt-5 text-base leading-8 text-gray-600">{surfersParadiseContent.themeParksIntro}</p>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {surfersParadiseContent.themeParks.map((park) => (
              <ContentCard key={park.label}>
                <div className="flex gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-car-red/10 text-car-red">
                    <Ticket className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="font-black text-gray-950">{park.label}</h3>
                    <p className="mt-1 text-sm text-gray-500">{park.detail}</p>
                    <p className="mt-2 text-sm font-bold text-car-red">{park.time}</p>
                    <p className="mt-2 text-sm leading-7 text-gray-600">{park.text}</p>
                  </div>
                </div>
              </ContentCard>
            ))}
          </div>
          <p className="mt-8 max-w-4xl text-base leading-8 text-gray-600">{surfersParadiseContent.themeParksClosing}</p>
        </div>
      </section>

      <section className="bg-gray-50 py-14 sm:py-16 lg:py-20">
        <div className="container mx-auto px-4">
          <div className="lg:w-[80%]">
            <h2 className="text-3xl font-black leading-tight text-gray-950 sm:text-4xl">
              Parking in Surfers Paradise
            </h2>
            <p className="mt-5 text-base leading-8 text-gray-600">{surfersParadiseContent.parkingIntro}</p>
            <ul className="mt-8 space-y-5 text-base leading-8 text-gray-700">
              {surfersParadiseContent.parking.map((item) => (
                <li key={item.title} className="flex gap-3">
                  <CheckCircle2 className="mt-1.5 h-5 w-5 shrink-0 text-car-red" />
                  <p>
                    <strong className="font-black text-gray-950">{item.title}</strong> - {item.text}
                  </p>
                </li>
              ))}
            </ul>
            <p className="mt-7 text-base leading-8 text-gray-600">{surfersParadiseContent.parkingClosing}</p>
          </div>
        </div>
      </section>

      <section className="bg-car-dark py-14 text-white sm:py-16 lg:py-20">
        <div className="container mx-auto px-4">
          <div className="mb-8 max-w-3xl">
            <h2 className="text-3xl font-black leading-tight sm:text-4xl">
              After Dark - Why a Hire Car Matters in Surfers
            </h2>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {surfersParadiseContent.afterDark.map((paragraph, index) => (
              <div key={paragraph} className="rounded-[1.5rem] border border-white/10 bg-white/8 p-6">
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white">
                  {index === 0 ? <Clock3 className="h-5 w-5" /> : <Car className="h-5 w-5" />}
                </div>
                <p className="leading-8 text-white/72">{paragraph}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-gray-50 py-14 sm:py-16 lg:py-20">
        <div className="container mx-auto px-4">
          <div className="mb-8 max-w-3xl">
            <h2 className="text-3xl font-black leading-tight text-gray-950 sm:text-4xl">
              Distances from Surfers Paradise
            </h2>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {surfersParadiseContent.distances.map((destination) => (
              <ContentCard key={destination.label}>
                <div className="flex gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-car-red/10 text-car-red">
                    <MapPin className="h-5 w-5" />
                  </span>
                  <div>
                    {destination.href ? (
                      <Link href={destination.href} className="font-black text-gray-950 hover:text-car-red">
                        {destination.label}
                      </Link>
                    ) : (
                      <h3 className="font-black text-gray-950">{destination.label}</h3>
                    )}
                    <p className="mt-2 text-sm leading-7 text-gray-600">{destination.time}</p>
                  </div>
                </div>
              </ContentCard>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-gray-50 py-14 sm:py-16 lg:py-20">
        <div className="container mx-auto px-4">
          <div className="mx-auto mb-8 max-w-3xl text-center">
            <span className="text-sm font-bold uppercase tracking-[0.22em] text-car-red">FAQ</span>
            <h2 className="mt-3 text-3xl font-black leading-tight text-gray-950 sm:text-4xl">
              Car Hire Surfers Paradise Questions
            </h2>
          </div>
          <div className="mx-auto max-w-3xl">
            <FAQAccordion faqs={faqs} />
          </div>
        </div>
      </section>

      <section className="bg-white py-14 sm:py-16 lg:py-20">
        <div className="container mx-auto px-4">
          <div className="mb-8 max-w-3xl">
            <h2 className="text-3xl font-black leading-tight text-gray-950 sm:text-4xl">
              Nearby Surfers Paradise car hire locations
            </h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {surfersParadiseContent.nearbyLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="group flex min-h-14 items-center justify-between rounded-2xl border border-gray-200 bg-white p-4 font-bold text-gray-950 transition hover:border-car-red/30 hover:text-car-red hover:shadow-md"
              >
                {link.label}
                <span className="text-xl leading-none transition group-hover:translate-x-1">-&gt;</span>
              </Link>
            ))}
            <Link
              href="/blog/gold-coast-theme-parks-car-hire-guide"
              className="group flex min-h-14 items-center justify-between rounded-2xl border border-gray-200 bg-white p-4 font-bold text-gray-950 transition hover:border-car-red/30 hover:text-car-red hover:shadow-md"
            >
              Gold Coast Theme Parks by Car
              <span className="text-xl leading-none transition group-hover:translate-x-1">-&gt;</span>
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  )
}
