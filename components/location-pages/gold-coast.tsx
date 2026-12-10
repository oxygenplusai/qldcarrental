import type { ReactNode } from "react"
import Link from "next/link"
import { CheckCircle2, Clock, MapPin, ShieldCheck } from "lucide-react"
import { Footer } from "@/components/footer"
import { FAQAccordion } from "@/components/faq-accordion"
import { Header } from "@/components/header"
import { HeroPicture } from "@/components/hero-picture"
import { LocationInventoryGrid } from "@/components/location-inventory-grid"
import { Button } from "@/components/ui/button"
import { goldCoastContent } from "@/lib/location-pages/content"
import type { LocationPageConfig } from "@/lib/locations"
import { buildLocationPageJsonLd, serializeLocationPageJsonLd } from "@/lib/seo/location-page-json-ld"
import { getPublicCarsByCitySlugs } from "@/lib/services/cars"
import type { CarCardData } from "@/lib/types"

interface GoldCoastPageProps {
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

const nearbyGoldCoastLinks = [
  { label: "Car hire Broadbeach", href: "/car-hire-broadbeach" },
  { label: "Car hire Surfers Paradise", href: "/car-hire-surfers-paradise" },
  { label: "Car hire Coolangatta", href: "/car-hire-coolangatta" },
  { label: "Car hire Gold Coast Airport", href: "/car-hire-gold-coast-airport" },
  { label: "Car hire Southport", href: "/car-hire-southport" },
  { label: "Car hire Burleigh Heads", href: "/car-hire-burleigh-heads" },
]

const goldCoastToBrisbaneLinks = [
  { label: "Browse Brisbane vehicles", href: "/rentals/queensland/brisbane" },
  { label: "Brisbane economy cars", href: "/rentals/queensland/brisbane/economy-cars" },
  { label: "Brisbane luxury cars", href: "/rentals/queensland/brisbane/luxury-cars" },
]

const goldCoastBlogLinks = [
  {
    label: "Gold Coast Road Trips — The 5 Best Drives",
    href: "/blog/gold-coast-road-trips-best-drives",
  },
  {
    label: "Gold Coast Theme Parks by Car",
    href: "/blog/gold-coast-theme-parks-car-hire-guide",
  },
]

export async function GoldCoastPage({ location }: GoldCoastPageProps) {
  const pageSchema = buildLocationPageJsonLd(location)
  const locationCars = await getLocationInventory(location)
  const faqs = goldCoastContent.faqs.map((faq, index) => ({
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
          <HeroPicture image={location.heroImage} alt="Car hire Gold Coast vehicle pickup near Arundel" />
          <div className="absolute inset-0 bg-linear-to-r from-car-darker/80 via-car-darker/50 to-car-red/40" />
          <div className="absolute inset-x-0 bottom-0 h-40 bg-linear-to-t from-car-darker/35 to-transparent" />

          <div className="container relative z-10 mx-auto flex min-h-[64vh] flex-col justify-center px-4 py-16 lg:min-h-[90vh]">
            <div className="max-w-4xl text-white">
              <h1 className="mt-6 max-w-4xl text-4xl font-black uppercase leading-[0.95] tracking-tight drop-shadow-[0_4px_14px_rgba(0,0,0,0.75)] sm:text-5xl lg:text-7xl">
                Car Hire Gold Coast
              </h1>
              <div className="mt-7 max-w-3xl space-y-5 text-base leading-8 text-white/90 drop-shadow-[0_2px_10px_rgba(0,0,0,0.7)] sm:text-lg">
                {goldCoastContent.heroIntro.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <Button asChild className="h-12 rounded-xl bg-car-red px-8 font-bold text-white hover:bg-car-red/90">
                  <a href="#gold-coast-fleet">View cars</a>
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

      <section id="gold-coast-fleet" className="bg-gray-50 py-14 sm:py-16 lg:py-20">
        <div className="container mx-auto px-4">
          <div className="mb-8 max-w-3xl">
            <h2 className="text-3xl font-black text-gray-950 sm:text-4xl">
              Available cars for hire in Gold Coast
            </h2>
          </div>
          <LocationInventoryGrid cars={locationCars} locationName="Gold Coast" />
        </div>
      </section>

      <section className="py-14 sm:py-16 lg:py-20">
        <div className="container mx-auto px-4">
          <div className="lg:w-[80%]">
            <div>
              <h2 className="text-3xl font-black leading-tight text-gray-950 sm:text-4xl">
                Why Hire a Car on the Gold Coast?
              </h2>
              <p className="mt-5 text-base leading-8 text-gray-600">
                The Gold Coast has excellent public transport along the main tourist corridor - but only along
                that corridor. The moment you want to reach Tamborine Mountain, the Currumbin Wildlife
                Sanctuary, Springbrook National Park, or the theme park cluster north of Coomera, public
                transport becomes unreliable or non-existent.
              </p>
            </div>
            <ul className="mt-8 space-y-5 text-base leading-8 text-gray-700">
              {goldCoastContent.whyHire.map((item) => (
                <li key={item.title} className="flex gap-3">
                  <CheckCircle2 className="mt-1.5 h-5 w-5 shrink-0 text-car-red" />
                  <p>
                    <span className="font-black text-gray-950">{item.title}</span>
                    {" - "}
                    {item.text}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="bg-car-dark py-14 text-white sm:py-16 lg:py-20">
        <div className="container mx-auto px-4">
          <div className="mb-8 max-w-3xl">
            <h2 className="text-3xl font-black leading-tight sm:text-4xl">
              Getting Around the Gold Coast by Car
            </h2>
            <p className="mt-5 text-base leading-8 text-white/72">
              Gold Coast driving is straightforward once you know the layout. The Pacific Motorway (M1) runs
              the full length of the coast from north to south. For surface streets, the main coastal road
              alternates between Gold Coast Highway and Remembrance Drive depending on the suburb.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {goldCoastContent.drivingTips.map((item) => (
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
          <div className="mb-8 max-w-3xl">
            <h2 className="text-3xl font-black leading-tight text-gray-950 sm:text-4xl">
              Popular Gold Coast Driving Routes
            </h2>
            <p className="mt-5 text-base leading-8 text-gray-600">Here are the routes guests ask about most:</p>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {goldCoastContent.popularRoutes.map((route, index) => (
              <ContentCard key={route}>
                <div className="flex items-start gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-car-red text-sm font-black text-white">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <p className="leading-7 text-gray-700">{route}</p>
                </div>
              </ContentCard>
            ))}
          </div>
        </div>
      </section>

      <section className="py-14 sm:py-16 lg:py-20">
        <div className="container mx-auto grid gap-8 px-4 lg:grid-cols-[1fr_0.9fr]">
          <ContentCard>
            <h2 className="text-3xl font-black leading-tight text-gray-950 sm:text-4xl">
              Our Gold Coast Fleet
            </h2>
            <p className="mt-5 text-base leading-8 text-gray-600">
              We run economy vehicles through to 7-seater people movers.
            </p>
            <div className="mt-7 grid gap-4">
              {goldCoastContent.fleet.map((item) => (
                <div key={item.title} className="rounded-2xl border border-gray-100 bg-gray-50 p-4">
                  <h3 className="font-black text-gray-950">{item.title}</h3>
                  <p className="mt-2 leading-7 text-gray-600">{item.text}</p>
                </div>
              ))}
            </div>
            <p className="mt-6 rounded-2xl bg-car-red/8 p-4 leading-7 text-gray-700">
              {goldCoastContent.fleetIncludes}
            </p>
          </ContentCard>

          <div className="rounded-[2rem] border border-car-red bg-car-red p-6 text-white shadow-sm sm:p-8">
            <h2 className="text-3xl font-black leading-tight sm:text-4xl">Pickup & Drop Off</h2>
            <div className="mt-6 space-y-5 text-base leading-8 text-white/88">
              {goldCoastContent.pickup.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
            <div className="mt-7 grid gap-3">
              <div className="flex items-center gap-3 rounded-2xl bg-white/10 p-4">
                <MapPin className="h-5 w-5 shrink-0" />
                <span className="font-bold">5 Wrights Place, Arundel QLD 4214</span>
              </div>
              <div className="flex items-center gap-3 rounded-2xl bg-white/10 p-4">
                <Clock className="h-5 w-5 shrink-0" />
                <span className="font-bold">Mon-Sat 8am-5pm, Sun 9am-3pm</span>
              </div>
              <div className="flex items-center gap-3 rounded-2xl bg-white/10 p-4">
                <ShieldCheck className="h-5 w-5 shrink-0" />
                <span className="font-bold">No airport surcharges</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-gray-50 py-14 sm:py-16 lg:py-20">
        <div className="container mx-auto px-4">
          <div className="mx-auto mb-8 max-w-3xl text-center">
            <span className="text-sm font-bold uppercase tracking-[0.22em] text-car-red">FAQ</span>
            <h2 className="mt-3 text-3xl font-black leading-tight text-gray-950 sm:text-4xl">
              Car Hire Gold Coast Questions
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
              Nearby Gold Coast Car Hire Locations
            </h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {nearbyGoldCoastLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="group flex min-h-14 items-center justify-between rounded-2xl border border-gray-200 bg-white p-4 font-bold text-gray-950 transition hover:border-car-red/30 hover:text-car-red hover:shadow-md"
              >
                {link.label}
                <span className="text-xl leading-none transition group-hover:translate-x-1">→</span>
              </Link>
            ))}
            {goldCoastToBrisbaneLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="group flex min-h-14 items-center justify-between rounded-2xl border border-gray-200 bg-white p-4 font-bold text-gray-950 transition hover:border-car-red/30 hover:text-car-red hover:shadow-md"
              >
                {link.label}
                <span className="text-xl leading-none transition group-hover:translate-x-1">→</span>
              </Link>
            ))}
            {goldCoastBlogLinks.map((link) => (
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
