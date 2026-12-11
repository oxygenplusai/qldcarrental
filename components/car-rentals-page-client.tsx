"use client"

import { Suspense, startTransition, useDeferredValue, useEffect, useState } from "react"
import Link from "next/link"
import Image from "next/image"
import useSWR from "swr"
import { ChevronRight, Grid3X3, LayoutList, Phone, SlidersHorizontal } from "lucide-react"
import { usePathname, useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { CarCard } from "@/components/car-card"
import { FilterSidebar } from "@/components/filter-sidebar"
import { normalizeCarType } from "@/lib/car-types"
import {
  countActiveFilterParamsFromState,
  getFacetedHeadDirectives,
} from "@/lib/seo/faceted-navigation"
import { slugify } from "@/lib/slug"
import type { CarCardData, PublicCarsCatalogData } from "@/lib/types"

const DEFAULT_VISIBLE_CARS = 12
const CARS_PER_SHOW_MORE = 9
const CATALOG_ENDPOINT = "/api/public/cars"

interface CarRentalsPageClientProps {
  initialData: PublicCarsCatalogData
  promotions: Array<{
    id: string
    title: string
    subtitle: string
    image: string
    bgColor: string
  }>
}

interface FilterState {
  selectedBrandSlugs: string[]
  selectedCarTypeSlug: string | null
  minPrice: number
  maxPrice: number
}

interface RentalCatalogLayoutProps extends CarRentalsPageClientProps {
  catalog: PublicCarsCatalogData
  filteredCars: CarCardData[]
  hasError: boolean
  isLoading: boolean
  isValidating: boolean
  selectedBrandSlugs: string[]
  selectedCarTypeSlug: string | null
  selectedPriceRange: [number, number]
  showFilters: boolean
  viewMode: "grid" | "list"
  visibleCars: number
  onOpenFilters: () => void
  onCloseFilters: () => void
  onToggleBrand: (brandSlug: string) => void
  onSelectCarType: (carTypeSlug: string | null) => void
  onSelectPriceRange: (range: [number, number]) => void
  onResetFilters: () => void
  onLoadMore: () => void
  onSetViewMode: (viewMode: "grid" | "list") => void
  onSelectBrandShortcut: (brandSlug: string) => void
}

function normalizeQueryArray(params: URLSearchParams, key: string) {
  return params
    .getAll(key)
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean)
}

function parseOptionalNumber(params: URLSearchParams, key: string) {
  const rawValue = params.get(key)

  if (!rawValue) {
    return null
  }

  const parsedValue = Number(rawValue)

  if (!Number.isFinite(parsedValue) || parsedValue < 0) {
    return null
  }

  return Math.round(parsedValue)
}

function normalizeCarTypeSlug(value: string | null, carTypes: PublicCarsCatalogData["carTypes"]) {
  if (!value) {
    return null
  }

  const normalizedValue = value.trim().toLowerCase()
  const normalizedSlug = normalizeCarType(normalizedValue).slug

  return carTypes.some((type) => type.slug === normalizedSlug) ? normalizedSlug : null
}

function buildFilterStateFromSearchParams(params: URLSearchParams, catalog: PublicCarsCatalogData): FilterState {
  const selectedBrandSlugs = normalizeQueryArray(params, "brand")
  const selectedCarTypeSlug = normalizeCarTypeSlug(
    params.get("type") ?? params.get("category"),
    catalog.carTypes
  )
  const requestedMinPrice = parseOptionalNumber(params, "minPrice")
  const requestedMaxPrice = parseOptionalNumber(params, "maxPrice")
  const minPrice =
    requestedMinPrice === null
      ? catalog.priceBounds.min
      : Math.min(Math.max(requestedMinPrice, catalog.priceBounds.min), catalog.priceBounds.max)
  const maxPrice =
    requestedMaxPrice === null
      ? catalog.priceBounds.max
      : Math.max(Math.min(requestedMaxPrice, catalog.priceBounds.max), minPrice)

  return {
    selectedBrandSlugs,
    selectedCarTypeSlug,
    minPrice,
    maxPrice,
  }
}

function buildFilterQueryString(
  selectedBrandSlugs: string[],
  selectedCarTypeSlug: string | null,
  minPrice: number,
  maxPrice: number,
  priceBounds: PublicCarsCatalogData["priceBounds"]
) {
  const params = new URLSearchParams()

  selectedBrandSlugs.forEach((brandSlug) => {
    params.append("brand", brandSlug)
  })

  if (selectedCarTypeSlug) {
    params.set("type", selectedCarTypeSlug)
  }

  if (minPrice > priceBounds.min) {
    params.set("minPrice", String(minPrice))
  }

  if (maxPrice < priceBounds.max) {
    params.set("maxPrice", String(maxPrice))
  }

  return params.toString()
}

function filterCars(cars: CarCardData[], filters: FilterState) {
  return cars.filter((car) => {
    const carBrandSlug = slugify(car.brand)
    const carCategorySlug = normalizeCarType(car.category).slug

    if (filters.selectedBrandSlugs.length > 0 && !filters.selectedBrandSlugs.includes(carBrandSlug)) {
      return false
    }

    if (filters.selectedCarTypeSlug && carCategorySlug !== filters.selectedCarTypeSlug) {
      return false
    }

    return car.prices.daily.new >= filters.minPrice && car.prices.daily.new <= filters.maxPrice
  })
}

function ListingSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 sm:gap-6">
      {Array.from({ length: 6 }).map((_, index) => (
        <div key={index} className="overflow-hidden rounded-3xl border border-gray-200 bg-white">
          <div className="aspect-[4/3] animate-pulse bg-gray-200" />
          <div className="space-y-4 p-5">
            <div className="h-6 animate-pulse rounded bg-gray-200" />
            <div className="grid grid-cols-2 gap-3">
              <div className="h-14 animate-pulse rounded bg-gray-100" />
              <div className="h-14 animate-pulse rounded bg-gray-100" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="h-11 animate-pulse rounded bg-gray-100" />
              <div className="h-11 animate-pulse rounded bg-gray-100" />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

function RentalCatalogLayout({
  catalog,
  filteredCars,
  hasError,
  initialData: _initialData,
  isLoading,
  isValidating,
  onCloseFilters,
  onLoadMore,
  onOpenFilters,
  onResetFilters,
  onSelectBrandShortcut,
  onSelectCarType,
  onSelectPriceRange,
  onSetViewMode,
  onToggleBrand,
  promotions,
  selectedBrandSlugs,
  selectedCarTypeSlug,
  selectedPriceRange,
  showFilters,
  viewMode,
  visibleCars,
}: RentalCatalogLayoutProps) {
  return (
    <div className="min-h-screen bg-gray-50">
      <Header />

      <section className="relative overflow-hidden bg-[linear-gradient(135deg,#041729_0%,#072540_48%,#0F4C81_100%)] py-10 sm:py-12 lg:py-16">
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-15"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.08) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />
        <div className="container relative z-10 mx-auto px-4">
          <div className="max-w-2xl">
            <h1 className="text-3xl font-black text-white sm:text-4xl lg:text-5xl">
              Car Rentals: Browse Our Fleet
            </h1>
            <p className="mt-3 text-base text-gray-300 sm:text-lg">
              Browse our extensive collection of premium vehicles at competitive prices.
            </p>
          </div>
        </div>
      </section>

      <div className="border-b bg-white shadow-sm">
        <div className="container mx-auto flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2 overflow-x-auto text-xs sm:gap-4 sm:text-sm">
            <button
              type="button"
              onClick={() => onSelectCarType(null)}
              className={`whitespace-nowrap ${
                selectedCarTypeSlug === null ? "font-medium text-car-dark" : "text-gray-600 hover:text-car-yellow"
              }`}
            >
              All Cars
            </button>
            {catalog.carTypes.map((option) => (
              <div key={option.slug} className="flex items-center gap-2 sm:gap-4">
                <span className="text-gray-300">|</span>
                <button
                  type="button"
                  onClick={() => onSelectCarType(option.slug)}
                  className={`whitespace-nowrap transition-colors ${
                    selectedCarTypeSlug === option.slug
                      ? "font-medium text-car-dark"
                      : "text-gray-600 hover:text-car-yellow"
                  }`}
                >
                  {option.label}
                </button>
              </div>
            ))}
          </div>
          <a href="tel:+611800753227" className="flex items-center gap-2 text-car-dark transition-colors hover:text-car-yellow">
            <Phone className="h-4 w-4" />
            <span className="hidden text-sm font-bold sm:inline">+61 1800753227</span>
          </a>
        </div>
      </div>

      <main className="container mx-auto px-4 py-6 sm:py-8">
        <nav className="mb-4 flex flex-wrap items-center gap-2 text-xs text-gray-500 sm:mb-6 sm:text-sm">
          <Link href="/" className="transition-colors hover:text-car-dark">
            Home
          </Link>
          <ChevronRight className="h-3 w-3 sm:h-4 sm:w-4" />
          <span className="font-medium text-car-dark">Rental Cars</span>
        </nav>

        <div className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 sm:text-3xl">All Rental Cars</h2>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-gray-500">
              <span>{filteredCars.length} vehicles available</span>
              {isValidating ? <span className="text-car-yellow">Refreshing inventory...</span> : null}
              {hasError ? <span className="text-car-red">Live inventory sync is temporarily unavailable.</span> : null}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-1 rounded-lg bg-gray-100 p-1 sm:flex">
              <button
                type="button"
                onClick={() => onSetViewMode("grid")}
                className={`rounded-md p-2 transition-colors ${
                  viewMode === "grid" ? "bg-white shadow-sm" : "hover:bg-gray-200"
                }`}
                aria-label="Grid view"
              >
                <Grid3X3 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onSetViewMode("list")}
                className={`rounded-md p-2 transition-colors ${
                  viewMode === "list" ? "bg-white shadow-sm" : "hover:bg-gray-200"
                }`}
                aria-label="List view"
              >
                <LayoutList className="h-4 w-4" />
              </button>
            </div>
            <Button variant="outline" className="rounded-xl lg:hidden" onClick={onOpenFilters}>
              <SlidersHorizontal className="mr-2 h-4 w-4" />
              Filters
            </Button>
          </div>
        </div>

        <div className="flex items-start gap-6 lg:gap-8">
          <FilterSidebar
            brandOptions={catalog.brandOptions}
            carTypes={catalog.carTypes}
            selectedBrandSlugs={selectedBrandSlugs}
            selectedCarTypeSlug={selectedCarTypeSlug}
            priceBounds={catalog.priceBounds}
            selectedMinPrice={selectedPriceRange[0]}
            selectedMaxPrice={selectedPriceRange[1]}
            isOpen={showFilters}
            onClose={onCloseFilters}
            onToggleBrand={onToggleBrand}
            onSelectCarType={onSelectCarType}
            onSelectPriceRange={onSelectPriceRange}
            onReset={onResetFilters}
          />

          <div className="min-w-0 flex-1">
            {isLoading && catalog.cars.length === 0 ? (
              <div className="mb-8">
                <ListingSkeleton />
              </div>
            ) : filteredCars.length > 0 ? (
              <div
                className={`mb-8 grid gap-4 sm:gap-6 ${
                  viewMode === "grid" ? "grid-cols-1 sm:grid-cols-2 xl:grid-cols-3" : "grid-cols-1"
                }`}
              >
                {filteredCars.slice(0, visibleCars).map((car, index) => (
                  <CarCard key={car.id} car={car} priority={index < 2} />
                ))}
              </div>
            ) : (
              <div className="mb-8 rounded-3xl border border-dashed border-gray-300 bg-white px-6 py-12 text-center">
                <p className="text-lg font-semibold text-gray-900">No cars match these filters yet.</p>
                <p className="mt-2 text-sm text-gray-500">
                  Try a different filter set or add inventory from the admin dashboard.
                </p>
              </div>
            )}

            {visibleCars < filteredCars.length ? (
              <div className="mb-12 text-center">
                <Button className="rounded-xl bg-car-yellow px-8 font-bold text-white hover:bg-car-red" onClick={onLoadMore}>
                  Show More
                </Button>
              </div>
            ) : null}

            <section className="mb-12" id="promotions">
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-xl font-bold text-gray-900 sm:text-2xl">Special Offers</h2>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {promotions.map((promo) => (
                  <div
                    key={promo.id}
                    className={`group relative min-h-[180px] overflow-hidden rounded-xl sm:min-h-[200px] ${promo.bgColor}`}
                  >
                    <div className="absolute inset-0 z-10 flex flex-col justify-between p-5 sm:p-6">
                      <div>
                        <span className="mb-2 inline-block rounded-full bg-white/20 px-2.5 py-1 text-xs text-white backdrop-blur-sm">
                          SPECIAL OFFER
                        </span>
                        <h3 className="text-lg font-bold text-white sm:text-xl">{promo.title}</h3>
                        <p className="mt-1 text-sm text-white/80">{promo.subtitle}</p>
                      </div>
                    </div>
                    <Image
                      src={promo.image}
                      alt={promo.title}
                      fill
                      className="object-cover opacity-30 transition-transform duration-500 group-hover:scale-105"
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      loading="lazy"
                    />
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}

function CarRentalsPageFallback(props: CarRentalsPageClientProps) {
  const allCars = props.initialData.cars

  return (
    <RentalCatalogLayout
      {...props}
      catalog={props.initialData}
      filteredCars={allCars}
      hasError={false}
      isLoading={false}
      isValidating={false}
      selectedBrandSlugs={[]}
      selectedCarTypeSlug={null}
      selectedPriceRange={[props.initialData.priceBounds.min, props.initialData.priceBounds.max]}
      showFilters={false}
      viewMode="grid"
      visibleCars={DEFAULT_VISIBLE_CARS}
      onOpenFilters={() => {}}
      onCloseFilters={() => {}}
      onToggleBrand={() => {}}
      onSelectCarType={() => {}}
      onSelectPriceRange={() => {}}
      onResetFilters={() => {}}
      onLoadMore={() => {}}
      onSetViewMode={() => {}}
      onSelectBrandShortcut={() => {}}
    />
  )
}

function CarRentalsPageClientContent(props: CarRentalsPageClientProps) {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [showFilters, setShowFilters] = useState(false)
  const [visibleCars, setVisibleCars] = useState(DEFAULT_VISIBLE_CARS)
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid")
  const [selectedBrandSlugs, setSelectedBrandSlugs] = useState<string[]>(() =>
    buildFilterStateFromSearchParams(new URLSearchParams(searchParams.toString()), props.initialData).selectedBrandSlugs
  )
  const [selectedCarTypeSlug, setSelectedCarTypeSlug] = useState<string | null>(() =>
    buildFilterStateFromSearchParams(new URLSearchParams(searchParams.toString()), props.initialData).selectedCarTypeSlug
  )
  const [selectedPriceRange, setSelectedPriceRange] = useState<[number, number]>(() => {
    const filters = buildFilterStateFromSearchParams(
      new URLSearchParams(searchParams.toString()),
      props.initialData
    )

    return [filters.minPrice, filters.maxPrice]
  })
  const { data, error, isLoading, isValidating } = useSWR<PublicCarsCatalogData>(CATALOG_ENDPOINT, {
    fallbackData: props.initialData,
  })

  const catalog = data ?? props.initialData
  const deferredFilterState = useDeferredValue({
    selectedBrandSlugs,
    selectedCarTypeSlug,
    minPrice: selectedPriceRange[0],
    maxPrice: selectedPriceRange[1],
  })
  const filteredCars = filterCars(catalog.cars, deferredFilterState)
  const activeFilterKey = `${selectedBrandSlugs.slice().sort().join("|")}::${selectedCarTypeSlug ?? ""}::${
    selectedPriceRange[0]
  }::${selectedPriceRange[1]}`

  useEffect(() => {
    const queryString = buildFilterQueryString(
      selectedBrandSlugs,
      selectedCarTypeSlug,
      selectedPriceRange[0],
      selectedPriceRange[1],
      catalog.priceBounds
    )
    const nextUrl = queryString ? `${pathname}?${queryString}` : pathname

    startTransition(() => {
      window.history.replaceState(null, "", nextUrl)
    })
  }, [
    catalog.priceBounds.max,
    catalog.priceBounds.min,
    pathname,
    selectedBrandSlugs,
    selectedCarTypeSlug,
    selectedPriceRange,
  ])

  useEffect(() => {
    const { shouldNoindex } = getFacetedHeadDirectives(
      pathname,
      countActiveFilterParamsFromState({
        selectedBrandSlugs,
        selectedCarTypeSlug,
        minPrice: selectedPriceRange[0],
        maxPrice: selectedPriceRange[1],
        defaultMinPrice: catalog.priceBounds.min,
        defaultMaxPrice: catalog.priceBounds.max,
      })
    )

    let robotsElement = document.querySelector<HTMLMetaElement>("meta[name='robots']")

    if (shouldNoindex) {
      if (!robotsElement) {
        robotsElement = document.createElement("meta")
        robotsElement.name = "robots"
        document.head.appendChild(robotsElement)
      }

      robotsElement.content = "noindex, follow"
      return
    }

    if (robotsElement?.content.toLowerCase().includes("noindex")) {
      robotsElement.remove()
    }
  }, [
    catalog.priceBounds.max,
    catalog.priceBounds.min,
    pathname,
    selectedBrandSlugs,
    selectedCarTypeSlug,
    selectedPriceRange,
  ])

  useEffect(() => {
    setVisibleCars(DEFAULT_VISIBLE_CARS)
  }, [activeFilterKey])

  useEffect(() => {
    setSelectedPriceRange((current) => {
      const min = Math.min(Math.max(current[0], catalog.priceBounds.min), catalog.priceBounds.max)
      const max = Math.max(Math.min(current[1], catalog.priceBounds.max), min)

      if (min === current[0] && max === current[1]) {
        return current
      }

      return [min, max]
    })
  }, [catalog.priceBounds.max, catalog.priceBounds.min])

  useEffect(() => {
    const availableBrands = new Set(catalog.brandOptions.map((brand) => brand.slug))

    setSelectedBrandSlugs((current) => {
      const next = current.filter((slug) => availableBrands.has(slug))
      return next.length === current.length ? current : next
    })
  }, [catalog.brandOptions])

  const toggleBrand = (brandSlug: string) => {
    setSelectedBrandSlugs((current) =>
      current.includes(brandSlug)
        ? current.filter((slug) => slug !== brandSlug)
        : [...current, brandSlug]
    )
  }

  const resetFilters = () => {
    setSelectedBrandSlugs([])
    setSelectedCarTypeSlug(null)
    setSelectedPriceRange([catalog.priceBounds.min, catalog.priceBounds.max])
  }

  const loadMore = () => {
    setVisibleCars((current) => Math.min(current + CARS_PER_SHOW_MORE, filteredCars.length))
  }

  const selectBrandShortcut = (brandSlug: string) => {
    setSelectedBrandSlugs([brandSlug])
    setShowFilters(false)
  }

  return (
    <RentalCatalogLayout
      {...props}
      catalog={catalog}
      filteredCars={filteredCars}
      hasError={Boolean(error)}
      isLoading={isLoading}
      isValidating={isValidating}
      selectedBrandSlugs={selectedBrandSlugs}
      selectedCarTypeSlug={selectedCarTypeSlug}
      selectedPriceRange={selectedPriceRange}
      showFilters={showFilters}
      viewMode={viewMode}
      visibleCars={visibleCars}
      onOpenFilters={() => setShowFilters(true)}
      onCloseFilters={() => setShowFilters(false)}
      onToggleBrand={toggleBrand}
      onSelectCarType={setSelectedCarTypeSlug}
      onSelectPriceRange={setSelectedPriceRange}
      onResetFilters={resetFilters}
      onLoadMore={loadMore}
      onSetViewMode={setViewMode}
      onSelectBrandShortcut={selectBrandShortcut}
    />
  )
}

export function CarRentalsPageClient(props: CarRentalsPageClientProps) {
  return (
    <Suspense fallback={<CarRentalsPageFallback {...props} />}>
      <CarRentalsPageClientContent {...props} />
    </Suspense>
  )
}
