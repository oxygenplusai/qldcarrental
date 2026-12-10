import Link from "next/link"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { CarCard } from "@/components/car-card"
import { SeoBreadcrumbs } from "@/components/seo-breadcrumbs"
import { Button } from "@/components/ui/button"
import { buildPageJsonLd, serializePageJsonLd } from "@/lib/seo/page-json-ld"
import type { CarCardData } from "@/lib/types"

interface RentalsHierarchyPageProps {
  title: string
  description: string
  breadcrumbs: Array<{
    label: string
    href?: string
  }>
  currentPath: string
  cars: CarCardData[]
}

export function RentalsHierarchyPage({
  title,
  description,
  breadcrumbs,
  currentPath,
  cars,
}: RentalsHierarchyPageProps) {
  const pageSchema = buildPageJsonLd({
    name: title,
    path: currentPath,
    description,
  })

  return (
    <div className="min-h-screen bg-gray-50">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializePageJsonLd(pageSchema) }}
      />
      <Header />

      <div className="border-b bg-white">
        <div className="container mx-auto px-4 py-3">
          <SeoBreadcrumbs items={breadcrumbs} currentPath={currentPath} />
        </div>
      </div>

      <main className="container mx-auto px-4 py-8 sm:py-10">
        <div className="mb-8 max-w-3xl">
          <h1 className="text-3xl font-black text-gray-900 sm:text-4xl">{title}</h1>
          <p className="mt-3 text-base leading-relaxed text-gray-600 sm:text-lg">{description}</p>
        </div>

        {cars.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 sm:gap-6">
            {cars.map((car) => (
              <CarCard key={car.id} car={car} />
            ))}
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed border-gray-300 bg-white px-6 py-12 text-center">
            <p className="text-lg font-semibold text-gray-900">No cars are listed in this section yet.</p>
            <p className="mt-2 text-sm text-gray-500">
              Browse the full fleet or check back after new inventory is added.
            </p>
            <Button className="mt-6 rounded-xl bg-car-yellow text-white hover:bg-car-red" asChild>
              <Link href="/car-rentals">Browse All Cars</Link>
            </Button>
          </div>
        )}
      </main>

      <Footer />
    </div>
  )
}
