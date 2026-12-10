import type { ReactNode } from "react"
import Link from "next/link"
import { Clock, MapPin, Plane, ShieldCheck } from "lucide-react"
import { Footer } from "@/components/footer"
import { FAQAccordion } from "@/components/faq-accordion"
import { Header } from "@/components/header"
import { HeroPicture } from "@/components/hero-picture"
import { LocationInventoryGrid } from "@/components/location-inventory-grid"
import { Button } from "@/components/ui/button"
import { goldCoastAirportContent } from "@/lib/location-pages/content"
import type { LocationPageConfig } from "@/lib/locations"
import { buildLocationPageJsonLd, serializeLocationPageJsonLd } from "@/lib/seo/location-page-json-ld"
import { getPublicCarsByCitySlugs } from "@/lib/services/cars"
import type { CarCardData } from "@/lib/types"

interface GoldCoastAirportPageProps {
  location: LocationPageConfig
}

type RichTextSegment = {
  text: string
  href?: string
}

type RichParagraph = string | RichTextSegment[]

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

function RichParagraphText({ paragraph }: { paragraph: RichParagraph }) {
  if (typeof paragraph === "string") {
    return <>{paragraph}</>
  }

  return (
    <>
      {paragraph.map((segment, index) =>
        segment.href ? (
          <Link key={`${segment.text}-${index}`} href={segment.href} className="font-bold underline underline-offset-4">
            {segment.text}
          </Link>
        ) : (
          <span key={`${segment.text}-${index}`}>{segment.text}</span>
        )
      )}
    </>
  )
}

export async function GoldCoastAirportPage({ location }: GoldCoastAirportPageProps) {
  const pageSchema = buildLocationPageJsonLd(location)
  const locationCars = await getLocationInventory(location)
  const faqs = goldCoastAirportContent.faqs.map((faq, index) => ({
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
          <HeroPicture image={location.heroImage} alt="Car hire Gold Coast Airport OOL near Coolangatta" />
          <div className="absolute inset-0 bg-linear-to-r from-car-darker/80 via-car-darker/50 to-car-red/40" />
          <div className="absolute inset-x-0 bottom-0 h-40 bg-linear-to-t from-car-darker/35 to-transparent" />

          <div className="container relative z-10 mx-auto flex min-h-[64vh] flex-col justify-center px-4 py-16 lg:min-h-[90vh]">
            <div className="max-w-4xl text-white">
              <h1 className="mt-6 max-w-4xl text-4xl font-black uppercase leading-[0.95] tracking-tight drop-shadow-[0_4px_14px_rgba(0,0,0,0.75)] sm:text-5xl lg:text-7xl">
                Car Hire Gold Coast Airport
              </h1>
              <div className="mt-7 max-w-3xl space-y-5 text-base leading-8 text-white/90 drop-shadow-[0_2px_10px_rgba(0,0,0,0.7)] sm:text-lg">
                {goldCoastAirportContent.heroIntro.map((paragraph, index) => (
                  <p key={index}>
                    <RichParagraphText paragraph={paragraph} />
                  </p>
                ))}
              </div>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <Button asChild className="h-12 rounded-xl bg-car-red px-8 font-bold text-white hover:bg-car-red/90">
                  <a href="#gold-coast-airport-fleet">View cars</a>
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

      <section id="gold-coast-airport-fleet" className="bg-gray-50 py-14 sm:py-16 lg:py-20">
        <div className="container mx-auto px-4">
          <div className="mb-8 max-w-3xl">
            <h2 className="text-3xl font-black text-gray-950 sm:text-4xl">
              Available cars for hire near Gold Coast Airport
            </h2>
          </div>
          <LocationInventoryGrid cars={locationCars} locationName="Gold Coast Airport" />
        </div>
      </section>

      <section className="py-14 sm:py-16 lg:py-20">
        <div className="container mx-auto px-4">
          <div className="lg:w-[80%]">
            <h2 className="text-3xl font-black leading-tight text-gray-950 sm:text-4xl">
              Arriving at Gold Coast Airport (OOL)
            </h2>
            <div className="mt-6 space-y-5 text-base leading-8 text-gray-600">
              {goldCoastAirportContent.arriving.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="bg-gray-50 py-14 sm:py-16 lg:py-20">
        <div className="container mx-auto px-4">
          <div className="mb-8 max-w-3xl">
            <h2 className="text-3xl font-black leading-tight text-gray-950 sm:text-4xl">
              Getting from OOL to Key Gold Coast Destinations
            </h2>
            <p className="mt-5 text-base leading-8 text-gray-600">
              Once you&apos;ve collected your vehicle, here are typical drive times from the airport area:
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {goldCoastAirportContent.destinations.map((destination) => (
              <ContentCard key={destination.label}>
                <div className="flex gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-car-red/10 text-car-red">
                    <Plane className="h-5 w-5" />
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
          <p className="mt-6 max-w-4xl rounded-2xl bg-white p-5 leading-8 text-gray-700 shadow-sm">
            {goldCoastAirportContent.destinationsNote}
          </p>
        </div>
      </section>

      <section className="py-14 sm:py-16 lg:py-20">
        <div className="container mx-auto grid gap-8 px-4 lg:grid-cols-[1fr_0.9fr]">
          <ContentCard>
            <h2 className="text-3xl font-black leading-tight text-gray-950 sm:text-4xl">
              Returning Your Vehicle at the End of Your Trip
            </h2>
            <div className="mt-6 space-y-5 text-base leading-8 text-gray-600">
              {goldCoastAirportContent.returning.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </ContentCard>

          <div className="rounded-[2rem] border border-car-red bg-car-red p-6 text-white shadow-sm sm:p-8">
            <h2 className="text-3xl font-black leading-tight sm:text-4xl">Airport pickup options</h2>
            <div className="mt-7 grid gap-3">
              <div className="flex items-center gap-3 rounded-2xl bg-white/10 p-4">
                <MapPin className="h-5 w-5 shrink-0" />
                <span className="font-bold">Arundel depot: 12 minutes from OOL</span>
              </div>
              <div className="flex items-center gap-3 rounded-2xl bg-white/10 p-4">
                <Clock className="h-5 w-5 shrink-0" />
                <span className="font-bold">Return before flights with time to spare</span>
              </div>
              <div className="flex items-center gap-3 rounded-2xl bg-white/10 p-4">
                <ShieldCheck className="h-5 w-5 shrink-0" />
                <span className="font-bold">No terminal surcharge</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-car-dark py-14 text-white sm:py-16 lg:py-20">
        <div className="container mx-auto px-4">
          <div className="mb-8 max-w-3xl">
            <h2 className="text-3xl font-black leading-tight sm:text-4xl">
              Driving from the Airport - What to Know
            </h2>
            <p className="mt-5 text-base leading-8 text-white/72">
              {goldCoastAirportContent.drivingIntro}
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {goldCoastAirportContent.drivingTips.map((item) => (
              <div key={item.title} className="rounded-[1.5rem] border border-white/10 bg-white/8 p-6">
                <h3 className="text-lg font-black">{item.title}</h3>
                <p className="mt-3 leading-7 text-white/72">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-gray-50 py-14 sm:py-16 lg:py-20">
        <div className="container mx-auto px-4">
          <div className="mx-auto mb-8 max-w-3xl text-center">
            <span className="text-sm font-bold uppercase tracking-[0.22em] text-car-red">FAQ</span>
            <h2 className="mt-3 text-3xl font-black leading-tight text-gray-950 sm:text-4xl">
              Car Hire Gold Coast Airport Questions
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
              Nearby Gold Coast Airport car hire locations
            </h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {goldCoastAirportContent.nearbyLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="group flex min-h-14 items-center justify-between rounded-2xl border border-gray-200 bg-white p-4 font-bold text-gray-950 transition hover:border-car-red/30 hover:text-car-red hover:shadow-md"
              >
                {link.label}
                <span className="text-xl leading-none transition group-hover:translate-x-1">→</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  )
}
