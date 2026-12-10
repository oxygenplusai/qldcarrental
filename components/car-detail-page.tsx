import { notFound } from "next/navigation"
import Link from "next/link"
import { ChevronRight, Phone, Shield, Check } from "lucide-react"
import { SeoBreadcrumbs } from "@/components/seo-breadcrumbs"
import { Button } from "@/components/ui/button"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { AnimatedSection } from "@/components/animated-section"
import { AnimatedHeading } from "@/components/animated-heading"
import { PriceTable } from "@/components/price-table"
import { CarSpecs } from "@/components/car-specs"
import { CarIncludes } from "@/components/car-includes"
import { CarCard } from "@/components/car-card"
import { CarImageGallery } from "@/components/car-image-gallery"
import { WhatsAppIcon } from "@/components/whatsapp-icon"
import { CarDetailBrandSection } from "@/components/car-detail-brand-section"
import { buildRentalsBreadcrumbItems } from "@/lib/seo/rentals-breadcrumbs"
import { getBrandOptions, getCarBySlug, getRelatedCars } from "@/lib/services/cars"
import { buildCarWhatsAppHref } from "@/lib/whatsapp"

interface CarDetailPageContentProps {
  slug: string
}

export async function CarDetailPageContent({ slug }: CarDetailPageContentProps) {
  let car: Awaited<ReturnType<typeof getCarBySlug>> = null
  let brands: Awaited<ReturnType<typeof getBrandOptions>> = []
  let relatedCars: Awaited<ReturnType<typeof getRelatedCars>> = []

  try {
    ;[car, brands, relatedCars] = await Promise.all([getCarBySlug(slug), getBrandOptions(), getRelatedCars(slug)])
  } catch (error) {
    console.error(`Failed to load car detail "${slug}".`, error)
  }

  if (!car) {
    notFound()
  }

  const breadcrumbs = buildRentalsBreadcrumbItems({
    stateName: car.stateName,
    stateSlug: car.stateSlug,
    cityName: car.cityName,
    citySlug: car.citySlug,
    categoryName: car.category,
    categorySlug: car.categorySlug,
    currentName: car.name,
  })
  const whatsappHref = buildCarWhatsAppHref({
    carName: car.name,
    detailHref: car.detailHref,
  })
  const reserveHref = `/reserve/${car.slug}`

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />

      <div className="border-b bg-white">
        <div className="container mx-auto px-4 py-3">
          <SeoBreadcrumbs items={breadcrumbs} currentPath={car.detailHref} />
        </div>
      </div>

      <main className="container mx-auto px-4 py-6 sm:py-8">
        <AnimatedSection className="mb-10 sm:mb-12">
          <div className="grid gap-6 lg:grid-cols-2 lg:gap-10">
            <CarImageGallery
              brand={car.brand}
              carName={car.name}
              cityName={car.cityName}
              featured={car.featured}
              images={car.images}
              fallbackImage={car.image}
            />

            <div>
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <span className="inline-block rounded-full bg-gray-100 px-3 py-1 text-sm font-medium text-gray-700">
                  {car.category}
                </span>
                <span className="inline-flex items-center gap-1 text-sm text-car-red">
                  <Check className="h-4 w-4" />
                  Available Now
                </span>
              </div>

              <AnimatedHeading as="h1" className="mb-4 text-2xl font-black text-gray-900 sm:text-3xl lg:text-4xl">{car.name}</AnimatedHeading>

            <div className="mb-6 flex flex-wrap items-center gap-3 text-xs text-gray-600 sm:gap-4 sm:text-sm">
              <span className="flex items-center gap-1.5">
                <Shield className="h-4 w-4 text-car-red" />
                Fully Insured
              </span>
              <span className="flex items-center gap-1.5">
                <Check className="h-4 w-4 text-car-red" />
                No Hidden Fees
              </span>
              <span className="flex items-center gap-1.5">
                <Check className="h-4 w-4 text-car-red" />
                Free Cancellation
              </span>
            </div>

            <div className="mb-6">
              <PriceTable prices={car.prices} />
              <p className="mt-2 text-xs leading-5 text-gray-600">
                Security Bond payable on collection, equivalent to one week&apos;s hire.
              </p>
            </div>

            <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Button
                className="rounded-xl bg-car-yellow py-6 font-bold text-white shadow-lg transition-all hover:bg-car-red hover:shadow-xl"
                asChild
              >
                <Link href={reserveHref} aria-label={`Reserve ${car.name}`}>
                  Book Now
                </Link>
              </Button>
              <Button className="rounded-xl bg-[#25D366] py-6 font-bold text-white hover:bg-[#1ebe5d]" asChild>
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <WhatsAppIcon className="mr-2 size-6" />
                  WhatsApp
                </a>
              </Button>
            </div>

            <a
              href="tel:+611800753227"
              className="flex items-center justify-center gap-3 rounded-xl bg-gray-100 p-4 transition-colors hover:bg-gray-200"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-car-yellow">
                <Phone className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="text-xs text-gray-500">Call for best price</p>
                <p className="text-lg font-bold text-gray-900">+61 1800753227</p>
              </div>
            </a>
          </div>
        </div>
      </AnimatedSection>

        <AnimatedSection className="mb-10 sm:mb-12">
          <div className="grid items-stretch gap-6 lg:grid-cols-3">
            <div className="h-full lg:col-span-2">
              <CarSpecs specs={car.specs} />
            </div>

            <div className="h-full">
              <CarIncludes includes={car.includes} />
            </div>
          </div>
        </AnimatedSection>

        <AnimatedSection className="mb-10 sm:mb-12">
          <div className="card-premium overflow-hidden">
            <h3 className="bg-car-dark p-4 text-lg font-bold text-white sm:p-5">About This Car</h3>
            <div className="p-5 sm:p-6">
              <p className="mb-6 leading-relaxed text-gray-600">{car.description}</p>
              <div>
                <h4 className="mb-3 font-semibold text-gray-900">Why Choose {car.name}?</h4>
                <ul className="grid gap-3 text-gray-600 sm:grid-cols-2">
                  {[
                    "Competitive daily, weekly, and monthly rates",
                    "No hidden charges or surprise fees",
                    "Free emergency roadside assistance",
                    "Flexible pickup and delivery options",
                  ].map((item, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <span className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-car-yellow/20">
                        <Check className="h-3 w-3 text-car-dark" />
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </AnimatedSection>

        {relatedCars.length > 0 ? (
          <AnimatedSection className="mb-10 sm:mb-12">
            <div className="mb-6 flex items-center justify-between">
              <AnimatedHeading as="h2" className="text-xl font-bold text-gray-900 sm:text-2xl">Similar Cars</AnimatedHeading>
              <Link
                href="/car-rentals"
                className="flex items-center gap-1 text-sm font-medium text-car-yellow hover:text-car-red"
              >
                View All
                <ChevronRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
              {relatedCars.map((relatedCar) => (
                <CarCard key={relatedCar.id} car={relatedCar} />
              ))}
            </div>
          </AnimatedSection>
        ) : null}
      </main>

      <CarDetailBrandSection brands={brands} />

      <Footer />
    </div>
  )
}
