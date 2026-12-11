import { Metadata } from "next"
import Link from "next/link"
import { Shield, Award, Users, Car, Clock, Headphones, CheckCircle2, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { AnimatedSection } from "@/components/animated-section"
import { AnimatedHeading } from "@/components/animated-heading"
import { ReadyToHitRoadCta } from "@/components/ready-to-hit-road-cta"
import { buildPageJsonLd, serializePageJsonLd } from "@/lib/seo/page-json-ld"
import { buildSocialMetadata } from "@/lib/seo/metadata"

const ABOUT_PAGE_DESCRIPTION =
  "Learn about Queensland Car Rental: 70+ vehicles, local Gold Coast and Brisbane pickup, 24/7 support and more than 10 years of rental experience."

export const metadata: Metadata = {
  title: "About Queensland Car Rental | Gold Coast Car Rental",
  description: ABOUT_PAGE_DESCRIPTION,
  ...buildSocialMetadata({
    title: "About Us",
    description: ABOUT_PAGE_DESCRIPTION,
    path: "/about",
    image: "/logo.svg",
  }),
}

const stats = [
  { value: "70+", label: "Vehicles Fleet", icon: Car },
  { value: "10+", label: "Years Experience", icon: Award },
  { value: "50K+", label: "Happy Customers", icon: Users },
  { value: "24/7", label: "Customer Support", icon: Headphones },
]

const values = [
  {
    title: "Reliability",
    description: "Every vehicle in our fleet is meticulously maintained to ensure your safety and comfort on the road.",
    icon: Shield,
  },
  {
    title: "Transparency",
    description: "No hidden fees, no surprises. What you see is what you pay. We believe in honest pricing.",
    icon: CheckCircle2,
  },
  {
    title: "Excellence",
    description: "From booking to return, we strive to exceed your expectations at every touchpoint.",
    icon: Award,
  },
  {
    title: "Availability",
    description: "Our team is available around the clock to assist you with any queries or emergencies.",
    icon: Clock,
  },
]

export default function AboutPage() {
  const pageSchema = buildPageJsonLd({
    type: "AboutPage",
    name: "About Queensland Car Rental",
    path: "/about",
    description: ABOUT_PAGE_DESCRIPTION,
  })

  return (
    <main className="min-h-screen bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializePageJsonLd(pageSchema) }}
      />
      <Header />

      {/* Hero Section */}
      <AnimatedSection className="relative bg-car-dark py-16 sm:py-20 lg:py-28 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-car-darker/90 to-car-dark/75" />
        <div 
          className="absolute inset-0 bg-cover bg-center opacity-40"
        />
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-3xl">
            <span className="inline-block bg-car-yellow/20 text-car-yellow text-sm font-medium px-4 py-1.5 rounded-full mb-4 animate-fade-in">
              About Us
            </span>
            <AnimatedHeading as="h1" className="text-4xl sm:text-5xl lg:text-6xl font-black text-white mb-6 animate-fade-in-up">
              Driving Excellence Across the <span className="text-car-yellow">Gold Coast</span>
            </AnimatedHeading>
            <p className="text-gray-300 text-lg sm:text-xl leading-relaxed animate-fade-in-up stagger-1">
              Queensland Car Rental has been the trusted choice for travelers seeking more than just a rental car. We skip the corporate airport fatigue to provide high-end vehicles and a level of personalized service that makes your journey truly unforgettable. From local residents to international visitors, we pride ourselves on being the most reliable partner for your Queensland adventure.
            </p>
          </div>
        </div>
      </AnimatedSection>

      {/* Stats Section */}
      <AnimatedSection className="py-8 sm:py-12 -mt-8 relative z-10">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {stats.map((stat, index) => (
              <div
                key={index}
                className={`card-premium p-6 text-center stagger-${(index % 4) + 1}`}
              >
                <div className="w-14 h-14 rounded-xl bg-car-yellow/10 flex items-center justify-center mx-auto mb-4">
                  <stat.icon className="h-7 w-7 text-car-yellow" />
                </div>
                <h3 className="text-3xl sm:text-4xl font-black text-gray-900 mb-1">{stat.value}</h3>
                <p className="text-gray-600 text-sm">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </AnimatedSection>

      {/* Story Section */}
      <AnimatedSection className="py-16 sm:py-20 lg:py-24">
        <div className="container mx-auto px-4">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <span className="text-car-yellow font-semibold uppercase tracking-wider text-sm">Our Story</span>
              <AnimatedHeading as="h2" className="text-3xl sm:text-4xl font-black text-gray-900 mt-2 mb-6">
                Redefining Gold Coast Car Hire
              </AnimatedHeading>
              <div className="space-y-4 text-gray-600 leading-relaxed">
                <p>
                  Queensland Car Rental was built on a single promise: to provide a better, more personal way to drive on the Gold Coast. We saw the long lines and hidden fees at the airport and decided to offer an alternative that values your time and your holiday experience.
                </p>
                <p>
                  Our carefully curated fleet offers everything from sleek, high-performance supercars to reliable, fuel-efficient family vehicles. We don&apos;t just rent cars; we provide the keys to your next Gold Coast adventure with a focus on transparency and quality.
                </p>
              </div>
              <Button
                className="mt-8 bg-car-yellow hover:bg-car-red text-white font-bold rounded-xl"
                asChild
              >
                <Link href="/car-rentals">
                  Explore Our Fleet
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>
            <div className="relative">
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-car-yellow/20 bg-[linear-gradient(135deg,#041729_0%,#072540_48%,#0F4C81_100%)] p-8 text-white shadow-xl flex flex-col justify-between">
                <div
                  aria-hidden="true"
                  className="absolute inset-0 opacity-15"
                  style={{
                    backgroundImage:
                      "linear-gradient(rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.08) 1px, transparent 1px)",
                    backgroundSize: "40px 40px",
                  }}
                />
                <div className="relative z-10">
                  <span className="inline-flex rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-sky-200">
                    Gold Coast &amp; Brisbane
                  </span>
                  <h3 className="mt-4 text-2xl font-black leading-tight text-white sm:text-3xl">
                    Local Service. Zero Airport Queues.
                  </h3>
                </div>
                <ul className="relative z-10 space-y-3 text-sm text-sky-100/85">
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-sky-300" />
                    Direct Arundel depot pickup &amp; local delivery
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-sky-300" />
                    Transparent daily, weekly &amp; monthly pricing
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-sky-300" />
                    24/7 local Queensland support team
                  </li>
                </ul>
              </div>
              {/* Floating Card */}
              <div className="absolute -bottom-6 -left-6 bg-car-dark text-white p-6 rounded-xl shadow-2xl border border-white/10 max-w-[200px]">
                <h4 className="text-3xl font-black text-sky-300">150+</h4>
                <p className="text-sm text-gray-300">Cars Available.</p>
              </div>
            </div>
          </div>
        </div>
      </AnimatedSection>

      {/* Values Section */}
      <AnimatedSection className="py-16 sm:py-20 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-car-yellow font-semibold uppercase tracking-wider text-sm">Our Values</span>
            <AnimatedHeading as="h2" className="text-3xl sm:text-4xl font-black text-gray-900 mt-2 mb-4">
              What Drives Us
            </AnimatedHeading>
            <p className="text-gray-600">
              Our core values guide everything we do, from vehicle maintenance to customer interactions.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {values.map((value, index) => (
              <div
                key={index}
                className={`card-premium p-6 text-center hover:border-car-yellow/30 stagger-${(index % 4) + 1}`}
              >
                <div className="w-16 h-16 rounded-2xl bg-car-yellow/10 flex items-center justify-center mx-auto mb-4">
                  <value.icon className="h-8 w-8 text-car-yellow" />
                </div>
                <h3 className="font-bold text-lg text-gray-900 mb-2">{value.title}</h3>
                <p className="text-gray-600 text-sm leading-relaxed">{value.description}</p>
              </div>
            ))}
          </div>
        </div>
      </AnimatedSection>

      <ReadyToHitRoadCta />

      <Footer />
    </main>
  )
}


