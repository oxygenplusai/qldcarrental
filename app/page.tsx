import Link from "next/link"
import { connection } from "next/server"
import { ArrowUpRight, Calendar, Car, Compass, MapPin, Briefcase, Sparkles, Star, Shield, Clock, Award } from "lucide-react"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { HeroSection } from "@/components/hero-section"
import { BrandStrip } from "@/components/brand-strip"
import { CarCard } from "@/components/car-card"
import { BlogCard } from "@/components/blog-card"
import { SectionTitle } from "@/components/section-title"
import { PromoBanner } from "@/components/promo-banner"
import { FAQAccordion } from "@/components/faq-accordion"
import { HomepageCtaButton } from "@/components/homepage-cta-button"
import { AnimatedSection } from "@/components/animated-section"
import { faqs, services } from "@/lib/data"
import { buildHomepageGraphJsonLd, serializeHomepageJsonLd } from "@/lib/seo/homepage-json-ld"
import { getLocationHref } from "@/lib/locations"
import { getBestSellingCars, getBrandOptions } from "@/lib/services/cars"
import { getLatestBlogPosts } from "@/lib/services/blog"
import { getHomepageSettings } from "@/lib/services/site-settings"

export const revalidate = 300

const homepageLocationTiles = [
  {
    slug: "car-hire-gold-coast",
    label: "Car Hire Gold Coast",
    meta: "Beaches, hotels, theme parks",
  },
  {
    slug: "car-hire-gold-coast-airport",
    label: "Car Hire Gold Coast Airport (OOL)",
    meta: "Coolangatta airport pickup",
  },
  {
    slug: "car-hire-surfers-paradise",
    label: "Car Hire Surfers Paradise",
    meta: "Hotel and apartment delivery",
  },
  {
    slug: "car-hire-broadbeach",
    label: "Car Hire Broadbeach",
    meta: "Surf Parade pickup",
  },
  {
    slug: "car-hire-burleigh-heads",
    label: "Car Hire Burleigh Heads",
    meta: "Beach and local pickup",
  },
  {
    slug: "car-hire-coolangatta",
    label: "Car Hire Coolangatta",
    meta: "Southern Gold Coast pickup",
  },
  {
    slug: "car-hire-southport",
    label: "Car Hire Southport",
    meta: "Gold Coast CBD pickup",
  },
  {
    slug: "car-hire-brisbane",
    label: "Car Hire Brisbane",
    meta: "CBD, inner suburbs and airport",
  },
  {
    slug: "car-hire-brisbane-airport",
    label: "Car Hire Brisbane Airport",
    meta: "Meet and greet pickup",
  },
  {
    slug: "car-hire-brisbane-cbd",
    label: "Car Hire Brisbane CBD",
    meta: "City and inner-suburb delivery",
  },
]

export default async function HomePage() {
  await connection()

  let bestSellingCars: Awaited<ReturnType<typeof getBestSellingCars>> = []
  let brands: Awaited<ReturnType<typeof getBrandOptions>> = []
  let latestBlogPosts: Awaited<ReturnType<typeof getLatestBlogPosts>> = []
  let heroImage: string | null = null
  let heroHeading: string | null = null
  let heroSubheading: string | null = null

  try {
    ;[bestSellingCars, brands, latestBlogPosts] = await Promise.all([
      getBestSellingCars(4),
      getBrandOptions(),
      getLatestBlogPosts(3),
    ])
  } catch (error) {
    console.error("Failed to load homepage database content.", error)
  }

  try {
    const homepageSettings = await getHomepageSettings()
    heroImage = homepageSettings.heroImage?.url ?? null
    heroHeading = homepageSettings.heroHeading
    heroSubheading = homepageSettings.heroSubheading
  } catch (error) {
    console.error("Failed to load homepage hero settings.", error)
  }

  const pageSchema = buildHomepageGraphJsonLd({ imageUrl: heroImage })
  return (
    <main className="min-h-screen bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeHomepageJsonLd(pageSchema) }}
      />
      <Header />

      {/* Hero Section */}
      <HeroSection heroImage={heroImage} heroHeading={heroHeading} heroSubheading={heroSubheading} />

      {/* Featured Fleet Section */}
      <AnimatedSection className="py-12 sm:py-16 lg:py-20 bg-white">
        <div className="container mx-auto px-4">
          <SectionTitle
            title="QUEENSLAND'S BEST-SELLING FLEET"
            subtitle="Our most booked listed vehicles, ranked by completed paid bookings."
          />
          {bestSellingCars.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {bestSellingCars.map((car, index) => (
                <div key={car.id} className={`animate-fade-in-up stagger-${index + 1}`}>
                  <CarCard car={car} priority={index < 2} />
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-3xl border border-dashed border-gray-300 bg-gray-50 px-6 py-12 text-center">
              <p className="text-lg font-semibold text-gray-900">No paid bookings to rank yet.</p>
              <p className="mt-2 text-sm text-gray-500">Vehicles will appear here as completed bookings are recorded.</p>
            </div>
          )}
          <div className="text-center mt-8 sm:mt-10">
            <HomepageCtaButton href="/car-rentals">View All Cars</HomepageCtaButton>
          </div>
        </div>
      </AnimatedSection>

      {/* Top Brands */}
      <BrandStrip brands={brands} />

      {/* Browse by Location */}
      <section
        className="qch-browse-by-location bg-white py-8 sm:py-10 lg:py-12"
        aria-labelledby="bbl-heading"
      >
        <div className="container mx-auto px-4">
          <div>
            <div className="mb-7 text-center">
              <h2 id="bbl-heading" className="text-2xl font-black tracking-tight text-balance text-gray-950 uppercase sm:text-3xl md:text-4xl lg:text-5xl">
                Browse car hire by location
              </h2>
            </div>
            <ul className="qch-location-grid grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {homepageLocationTiles.map((location, index) => (
                <li key={location.slug}>
                  <Link
                    href={getLocationHref(location.slug)}
                    className="group flex h-28 items-center justify-between gap-4 rounded-3xl border border-gray-200 bg-white p-5 text-gray-950 shadow-sm transition duration-300 hover:border-car-red/40 hover:shadow-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-car-red focus-visible:ring-offset-2"
                  >
                    <span>
                      <h3 className="block text-lg font-black leading-snug sm:text-xl line-clamp-2">{location.label}</h3>
                      <span className="mt-2 block text-xs font-bold uppercase tracking-[0.18em] text-gray-400 transition group-hover:text-car-red/75">
                        {location.meta}
                      </span>
                    </span>
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-car-red text-sm font-black text-white shadow-lg">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-7 flex justify-center">
              <HomepageCtaButton href="/locations">View all locations</HomepageCtaButton>
            </div>
          </div>
        </div>
      </section>

      {/* Promo Banner */}
      <PromoBanner variant="yellow" />

      {/* About Section */}
      <AnimatedSection className="py-12 sm:py-16 lg:py-20 bg-gray-50" id="about">
        <div className="container mx-auto px-4">
          <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
            <div>
              <span className="inline-block bg-car-yellow/20 text-car-dark text-sm font-semibold px-4 py-1.5 rounded-full mb-4">
                About Us
              </span>
              <h2 className="text-3xl sm:text-4xl font-black text-gray-900 mb-6">
                About Queensland Car Rental
              </h2>
              <h3 className="text-xl sm:text-2xl font-bold text-gray-900 mb-4">
                Gold Coast&apos;s Most Diverse Rental Fleet
              </h3>
              <p className="text-gray-600 leading-relaxed mb-4">
                Skip the massive airport queues and hidden fees. At Queensland Car Rental, we provide a
                personalized rental experience right in the heart of the Gold Coast. We believe finding
                the perfect car should be the easiest part of your journey.
              </p>
              <p className="text-gray-600 leading-relaxed mb-8">
                Whether you are looking for an exotic supercar to cruise Surfers Paradise, a premium SUV
                for a family Hinterland adventure, or a reliable economy car for daily errands, our
                expertly maintained fleet has you covered.
              </p>
              
              {/* Stats Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
                {[
                  { value: "70+", label: "Vehicles", icon: Award },
                  { value: "10+", label: "Years", icon: Clock },
                  { value: "50K+", label: "Customers", icon: Star },
                  { value: "24/7", label: "Support", icon: Shield },
                ].map((stat) => (
                  <div key={stat.label} className="text-center p-4 bg-white rounded-xl shadow-sm">
                    <stat.icon className="h-5 w-5 text-car-yellow mx-auto mb-2" />
                    <h4 className="font-bold text-xl sm:text-2xl text-car-dark">{stat.value}</h4>
                    <p className="text-gray-500 text-xs sm:text-sm">{stat.label}</p>
                  </div>
                ))}
              </div>
              
              <HomepageCtaButton href="/about">Learn More About Us</HomepageCtaButton>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              {[
                {
                  title: "Hatchback Cars",
                  subtitle: "Agile city & coastal driving",
                  href: "/car-rentals?type=hatchback-cars",
                  icon: Car,
                },
                {
                  title: "Sedan Cars",
                  subtitle: "Smooth highway comfort",
                  href: "/car-rentals?type=sedan-cars",
                  icon: Compass,
                },
                {
                  title: "Luxury Cars",
                  subtitle: "Executive & prestige fleet",
                  href: "/car-rentals?type=luxury-cars",
                  icon: Sparkles,
                },
                {
                  title: "SUV Cars",
                  subtitle: "Space for family & luggage",
                  href: "/car-rentals?type=suv-cars",
                  icon: Shield,
                },
              ].map((item, index) => {
                const CategoryIcon = item.icon
                return (
                  <Link
                    key={index}
                    href={item.href}
                    className="group relative flex aspect-4/3 flex-col justify-between overflow-hidden rounded-xl border border-car-yellow/20 bg-[linear-gradient(145deg,#041729_0%,#072540_52%,#0F4C81_100%)] p-4 sm:p-5 text-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-car-gold/60 hover:shadow-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-car-yellow focus-visible:ring-offset-2"
                    aria-label={`View ${item.title}`}
                  >
                    <div className="flex items-start justify-between">
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-sky-200 transition-colors group-hover:bg-white/15 group-hover:text-white">
                        <CategoryIcon className="h-5 w-5" />
                      </span>
                      <ArrowUpRight className="h-4 w-4 text-white/50 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" />
                    </div>
                    <div>
                      <h4 className="font-bold text-white text-sm sm:text-base">{item.title}</h4>
                      <p className="mt-0.5 text-sky-100/75 text-xs">{item.subtitle}</p>
                    </div>
                  </Link>
                )
              })}
            </div>
          </div>
        </div>
      </AnimatedSection>

      {/* Premium Services Section */}
      <AnimatedSection className="py-12 sm:py-16 lg:py-20 bg-car-dark relative overflow-hidden">
        <div className="container mx-auto px-4 relative z-10">
          <div className="text-center mb-10 sm:mb-12">
            <h2 className="text-3xl sm:text-4xl font-black text-white uppercase tracking-tight">
              Our Premium <span className="text-gradient">Services</span>
            </h2>
            <p className="text-gray-400 mt-2 max-w-2xl mx-auto text-sm sm:text-base">
              Tailored vehicle solutions for every traveler, from luxury weekend escapes to long-term local stays.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {services.map((service) => {
              const iconMap: Record<string, React.ElementType> = {
                "map-pin": MapPin,
                calendar: Calendar,
                star: Star,
                briefcase: Briefcase,
              }
              const Icon = iconMap[service.icon] || Star
              return (
                <div
                  key={service.id}
                  className="glass rounded-xl p-6 hover:bg-car-yellow transition-all group cursor-pointer border border-white/10 hover:border-car-yellow"
                >
                  <div className="w-14 h-14 bg-car-yellow/20 rounded-xl flex items-center justify-center mb-4 group-hover:bg-car-dark transition-colors">
                    <Icon className="h-7 w-7 text-car-yellow group-hover:text-car-yellow transition-colors" />
                  </div>
                  <h3 className="font-bold text-lg text-white group-hover:text-white mb-2 transition-colors">
                    {service.title}
                  </h3>
                  <p className="text-gray-400 text-sm group-hover:text-white/70 transition-colors leading-relaxed">
                    {service.description}
                  </p>
                </div>
              )
            })}
          </div>
        </div>

        {/* Subtle architectural grid overlay */}
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.12) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />
      </AnimatedSection>

      {/* FAQ Section */}
      <AnimatedSection className="py-12 sm:py-16 lg:py-20 bg-white">
        <div className="container mx-auto px-4">
          <SectionTitle
            title="Frequently Asked Questions"
            subtitle="Everything you need to know about renting a car in Queensland, Australia"
          />
          <div className="max-w-3xl mx-auto">
            <FAQAccordion faqs={faqs} />
          </div>
          <div className="text-center mt-8">
            <p className="text-gray-600 mb-4">Still have questions?</p>
            <HomepageCtaButton href="/contact">Contact Us</HomepageCtaButton>
          </div>
        </div>
      </AnimatedSection>

      {/* Blog Section */}
      <AnimatedSection className="py-12 sm:py-16 lg:py-20 bg-gray-50" id="blog">
        <div className="container mx-auto px-4">
          <SectionTitle
            title="Latest From Our Blog"
            subtitle="Car rental tips, guides, and Queensland, Australia travel insights"
          />
          {latestBlogPosts.length > 0 ? (
            <>
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {latestBlogPosts.map((post) => (
                  <BlogCard key={post.id} post={post} />
                ))}
              </div>

              <div className="mt-8 text-center">
                <HomepageCtaButton href="/blog">All Blogs</HomepageCtaButton>
              </div>
            </>
          ) : (
            <div className="rounded-3xl border border-dashed border-gray-300 bg-white px-6 py-12 text-center">
              <p className="text-lg font-semibold text-gray-900">Blog content is coming soon.</p>
            </div>
          )}
        </div>
      </AnimatedSection>

      {/* Footer */}
      <Footer />
    </main>
  )
}
