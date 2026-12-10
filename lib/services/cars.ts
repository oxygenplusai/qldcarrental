import { unstable_cache } from "next/cache"
import { FilterCategoryKind, Prisma } from "@prisma/client"
import type { z } from "zod"
import { ApiError } from "@/lib/api"
import { PUBLIC_BRANDS_TAG, PUBLIC_CARS_TAG } from "@/lib/cache-tags"
import { FIXED_CAR_TYPES, normalizeCarType } from "@/lib/car-types"
import { getCarDetailHref } from "@/lib/car-routes"
import {
  DEFAULT_ADMIN_PAGE_SIZE,
  DEFAULT_PUBLIC_PAGE_SIZE,
  MAX_ADMIN_PAGE_SIZE,
  MAX_PUBLIC_PAGE_SIZE,
  createPaginationMeta,
  resolvePagination,
} from "@/lib/pagination"
import { prisma } from "@/lib/prisma"
import { sanitizeLongFormText, sanitizePlainText } from "@/lib/sanitize"
import { getLocationStates, resolveCarLocation } from "@/lib/services/locations"
import { getMediaImageById, resolveMediaImages } from "@/lib/services/media"
import { rankCarsByPaidBookings } from "@/lib/car-sales"
import { slugify } from "@/lib/slug"
import { normalizeMediaStorageUrl } from "@/lib/uploads"
import type {
  AdminCarFormData,
  AdminCarListItem,
  CarCardData,
  CarDetailData,
  DashboardStats,
  FilterCategoryData,
  FilterOptionData,
  FixedCarTypeData,
  PaginatedResult,
  PublicCarsCatalogData,
} from "@/lib/types"
import { carPayloadSchema } from "@/lib/validation/car"

const BRAND_CATEGORY_NAME = "Brand"
const BRAND_CATEGORY_SLUG = "brand"
const BRAND_CATEGORY_KIND = FilterCategoryKind.BRAND
const DEFAULT_PUBLIC_PRICE_MAX = 2_500

const carCardSelect = {
  id: true,
  slug: true,
  name: true,
  brand: true,
  year: true,
  isListed: true,
  featured: true,
  pricePerDay: true,
  oldPricePerDay: true,
  pricePerWeek: true,
  oldPricePerWeek: true,
  pricePerMonth: true,
  oldPricePerMonth: true,
  updatedAt: true,
  images: {
    select: {
      url: true,
      image: {
        select: {
          url: true,
        },
      },
    },
    orderBy: {
      sortOrder: "asc",
    },
    take: 1,
  },
  specification: {
    select: {
      type: true,
    },
  },
  city: {
    select: {
      name: true,
      slug: true,
      state: {
        select: {
          name: true,
          slug: true,
        },
      },
    },
  },
} satisfies Prisma.CarSelect

const carDetailSelect = {
  id: true,
  slug: true,
  name: true,
  updatedAt: true,
  brand: true,
  year: true,
  isListed: true,
  featured: true,
  pricePerDay: true,
  oldPricePerDay: true,
  pricePerWeek: true,
  oldPricePerWeek: true,
  pricePerMonth: true,
  oldPricePerMonth: true,
  description: true,
  images: {
    select: {
      id: true,
      url: true,
      image: {
        select: {
          url: true,
        },
      },
    },
    orderBy: {
      sortOrder: "asc",
    },
  },
  specification: true,
  includes: true,
  city: {
    select: {
      id: true,
      name: true,
      slug: true,
      state: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
    },
  },
} satisfies Prisma.CarSelect

const adminCarFormSelect = {
  id: true,
  slug: true,
  name: true,
  brand: true,
  year: true,
  isListed: true,
  featured: true,
  pricePerDay: true,
  oldPricePerDay: true,
  pricePerWeek: true,
  oldPricePerWeek: true,
  pricePerMonth: true,
  oldPricePerMonth: true,
  description: true,
  images: {
    select: {
      id: true,
      imageId: true,
      url: true,
      fileName: true,
      image: {
        select: {
          id: true,
          url: true,
          fileName: true,
          altText: true,
        },
      },
    },
    orderBy: {
      sortOrder: "asc",
    },
  },
  specification: true,
  includes: true,
  city: {
    select: {
      id: true,
      stateId: true,
    },
  },
} satisfies Prisma.CarSelect

const carStructuredDataSelect = {
  slug: true,
  isListed: true,
  name: true,
  brand: true,
  year: true,
  pricePerDay: true,
  description: true,
  images: {
    select: {
      url: true,
      image: {
        select: {
          url: true,
        },
      },
    },
    orderBy: {
      sortOrder: "asc",
    },
    take: 1,
  },
  city: {
    select: {
      name: true,
      slug: true,
      state: {
        select: {
          name: true,
          slug: true,
        },
      },
    },
  },
  specification: {
    select: {
      type: true,
      engineSize: true,
      fuelType: true,
      seatingCapacity: true,
    },
  },
} satisfies Prisma.CarSelect

const filterCategoryWithOptions = {
  options: {
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: {
      logoImage: {
        select: {
          id: true,
          url: true,
          fileName: true,
          altText: true,
        },
      },
    },
  },
} satisfies Prisma.FilterCategoryInclude

type CarCardRecord = Prisma.CarGetPayload<{
  select: typeof carCardSelect
}>

type CarDetailRecord = Prisma.CarGetPayload<{
  select: typeof carDetailSelect
}>

type AdminCarFormRecord = Prisma.CarGetPayload<{
  select: typeof adminCarFormSelect
}>

type FilterCategoryRecord = Prisma.FilterCategoryGetPayload<{
  include: typeof filterCategoryWithOptions
}>

type CarStructuredDataRecord = Prisma.CarGetPayload<{
  select: typeof carStructuredDataSelect
}>

type CarPayloadInput = z.infer<typeof carPayloadSchema>

export interface CarStructuredData {
  slug: string
  name: string
  brand: string
  year?: number
  category: string
  description?: string
  image?: string
  detailHref: string
  stateName: string
  stateSlug: string
  cityName: string
  citySlug: string
  categorySlug: string
  engineSize?: string
  fuelType?: string
  seatingCapacity?: number
  pricePerDay: number
}

type CarPriceRecord = Pick<
  CarCardRecord,
  | "pricePerDay"
  | "oldPricePerDay"
  | "pricePerWeek"
  | "oldPricePerWeek"
  | "pricePerMonth"
  | "oldPricePerMonth"
>

const publicCarOrderBy = [{ pricePerDay: "asc" }, { updatedAt: "desc" }] satisfies Prisma.CarOrderByWithRelationInput[]

function mapFilterOption(option: FilterCategoryRecord["options"][number]): FilterOptionData {
  return {
    id: option.id,
    name: sanitizePlainText(option.name),
    slug: option.slug,
    logoUrl: option.logoImage?.url ?? option.logoUrl,
    logoImage: option.logoImage
      ? {
          id: option.logoImage.id,
          url: option.logoImage.url,
          fileName: option.logoImage.fileName,
          altText: option.logoImage.altText ? sanitizePlainText(option.logoImage.altText) : null,
        }
      : null,
  }
}

function mapFilterCategory(category: FilterCategoryRecord): FilterCategoryData {
  return {
    id: category.id,
    name: sanitizePlainText(category.name),
    slug: category.slug,
    kind: category.kind,
    isSystem: category.isSystem,
    options: category.options.map(mapFilterOption),
  }
}

function mapFixedCarTypes(): FixedCarTypeData[] {
  return FIXED_CAR_TYPES.map(({ slug, label, icon }) => ({ slug, label, icon }))
}

function booleanLabel(value?: boolean | null) {
  return value ? "Yes" : "No"
}

function mapPriceValue(value: number | null | undefined, fallback: number) {
  return value ?? fallback
}

function mapCarPrices(car: CarPriceRecord) {
  const dailyNew = car.pricePerDay
  const weeklyNew = mapPriceValue(car.pricePerWeek, dailyNew * 7)
  const monthlyNew = mapPriceValue(car.pricePerMonth, dailyNew * 30)

  return {
    daily: {
      old: mapPriceValue(car.oldPricePerDay, dailyNew),
      new: dailyNew,
    },
    weekly: {
      old: mapPriceValue(car.oldPricePerWeek, weeklyNew),
      new: weeklyNew,
    },
    monthly: {
      old: mapPriceValue(car.oldPricePerMonth, monthlyNew),
      new: monthlyNew,
    },
  }
}

function mapCarToCardData(car: CarCardRecord): CarCardData {
  const carType = normalizeCarType(car.specification?.type)
  const safeName = sanitizePlainText(car.name)
  const safeBrand = sanitizePlainText(car.brand)
  const safeStateName = sanitizePlainText(car.city.state.name)
  const safeCityName = sanitizePlainText(car.city.name)
  const detailHref = getCarDetailHref({
    slug: car.slug,
    stateSlug: car.city.state.slug,
    citySlug: car.city.slug,
    categorySlug: carType.slug,
  })

  return {
    id: car.id,
    slug: car.slug,
    name: safeName,
    brand: safeBrand,
    category: carType.label,
    categorySlug: carType.slug,
    image: car.images[0]?.image?.url ?? car.images[0]?.url ?? "/placeholder.jpg",
    featured: car.featured,
    stateName: safeStateName,
    stateSlug: car.city.state.slug,
    cityName: safeCityName,
    citySlug: car.city.slug,
    detailHref,
    updatedAt: car.updatedAt.toISOString(),
    prices: mapCarPrices(car),
  }
}

function mapCarToDetailData(car: CarDetailRecord): CarDetailData {
  const specification = car.specification
  const includes = car.includes
  const carType = normalizeCarType(specification?.type)
  const safeDescription = sanitizeLongFormText(car.description)
  const safeMileage = specification?.mileage ? sanitizePlainText(specification.mileage) : ""
  const safeEngineSize = specification?.engineSize ? sanitizePlainText(specification.engineSize) : ""
  const safeParkingSensor = specification?.parkingSensor ? sanitizePlainText(specification.parkingSensor) : ""
  const safeSecurityAmount = includes?.securityAmount ? sanitizePlainText(includes.securityAmount) : ""
  const safeDeliveryCharges = includes?.deliveryCharges ? sanitizePlainText(includes.deliveryCharges) : ""
  const safePaymentType = includes?.paymentType ? sanitizePlainText(includes.paymentType) : ""

  return {
    ...mapCarToCardData(car),
    description: safeDescription,
    images:
      car.images.length > 0
        ? car.images.map((image) => ({
            id: image.id,
            url: image.image?.url ?? image.url,
          }))
        : [
            {
              id: `${car.id}-placeholder`,
              url: "/placeholder.jpg",
            },
          ],
    specs: {
      unlimitedMileage: booleanLabel(specification?.unlimitedMileage),
      type: carType.label,
      mileage: safeMileage || "Not specified",
      engineSize: safeEngineSize || "Not specified",
      fuelType: specification?.fuelType ? sanitizePlainText(specification.fuelType) : "Not specified",
      bluetooth: booleanLabel(specification?.bluetooth),
      cruiseControl: booleanLabel(specification?.cruiseControl),
      aux: booleanLabel(specification?.aux),
      usb: booleanLabel(specification?.usb),
      seatingCapacity: String(specification?.seatingCapacity ?? 0),
      luggage: String(specification?.luggage ?? 0),
      navigation: booleanLabel(specification?.navigation),
      sunRoof: booleanLabel(specification?.sunRoof),
      reverseCamera: booleanLabel(specification?.reverseCamera),
      parkingSensor: safeParkingSensor || "No",
    },
    includes: {
      securityAmount: safeSecurityAmount || "Not specified",
      deliveryCharges: safeDeliveryCharges || "Not specified",
      freeCancellation: booleanLabel(includes?.freeCancellation),
      freeDelivery30Days: booleanLabel(includes?.freeDelivery30Days),
      support24x7: booleanLabel(includes?.support24x7),
      paymentType: safePaymentType || "Not specified",
    },
  }
}

function mapCarToStructuredData(car: CarStructuredDataRecord): CarStructuredData {
  const carType = normalizeCarType(car.specification?.type)
  const safeDescription = car.description ? sanitizeLongFormText(car.description) : ""
  const safeEngineSize = car.specification?.engineSize ? sanitizePlainText(car.specification.engineSize) : ""
  const safeFuelType = car.specification?.fuelType ? sanitizePlainText(car.specification.fuelType) : ""

  return {
    slug: car.slug,
    name: sanitizePlainText(car.name),
    brand: sanitizePlainText(car.brand),
    year: car.year ?? undefined,
    category: carType.label,
    description: safeDescription || undefined,
    image: car.images[0]?.image?.url ?? car.images[0]?.url ?? undefined,
    detailHref: getCarDetailHref({
      slug: car.slug,
      stateSlug: car.city.state.slug,
      citySlug: car.city.slug,
      categorySlug: carType.slug,
    }),
    stateName: sanitizePlainText(car.city.state.name),
    stateSlug: car.city.state.slug,
    cityName: sanitizePlainText(car.city.name),
    citySlug: car.city.slug,
    categorySlug: carType.slug,
    engineSize: safeEngineSize || undefined,
    fuelType: safeFuelType || undefined,
    seatingCapacity: car.specification?.seatingCapacity ?? undefined,
    pricePerDay: car.pricePerDay,
  }
}

function mapFallbackBrandOptions(brandNames: string[]): FilterOptionData[] {
  const seen = new Set<string>()

  return brandNames
    .map((name) => sanitizePlainText(name))
    .filter((name) => {
      const normalized = name.toLowerCase()

      if (!name || seen.has(normalized)) {
        return false
      }

      seen.add(normalized)
      return true
    })
    .sort((left, right) => left.localeCompare(right))
    .map((name) => ({
      id: `brand-${slugify(name)}`,
      name,
      slug: slugify(name),
      logoUrl: null,
      logoImage: null,
    }))
}

type AdminListQuery = {
  page?: number
  pageSize?: number
  search?: string
}

type PublicCarsPageQuery = {
  page?: number
  pageSize?: number
  brand?: string
  type?: string
  minPrice?: number
  maxPrice?: number
  featured?: boolean
}

type PublicHierarchyCarsQuery = {
  stateSlug?: string
  citySlug?: string
  categorySlug?: string
}

function buildAdminCarWhere(search?: string): Prisma.CarWhereInput {
  const normalizedSearch = search?.trim()

  if (!normalizedSearch) {
    return {}
  }

  return {
    OR: [
      {
        name: {
          contains: normalizedSearch,
        },
      },
      {
        brand: {
          contains: normalizedSearch,
        },
      },
      {
        slug: {
          contains: normalizedSearch,
        },
      },
    ],
  }
}

function buildPublicCarsWhere(filters: PublicCarsPageQuery = {}): Prisma.CarWhereInput {
  const where: Prisma.CarWhereInput = {
    isListed: true,
  }

  if (typeof filters.featured === "boolean") {
    where.featured = filters.featured
  }

  if (filters.brand?.trim()) {
    where.brand = filters.brand.trim()
  }

  if (typeof filters.minPrice === "number" || typeof filters.maxPrice === "number") {
    where.pricePerDay = {
      ...(typeof filters.minPrice === "number" ? { gte: filters.minPrice } : {}),
      ...(typeof filters.maxPrice === "number" ? { lte: filters.maxPrice } : {}),
    }
  }

  if (filters.type?.trim()) {
    where.specification = {
      is: {
        type: normalizeCarType(filters.type.trim()).label,
      },
    }
  }

  return where
}

function buildPublicHierarchyCarsWhere(filters: PublicHierarchyCarsQuery = {}): Prisma.CarWhereInput {
  const where: Prisma.CarWhereInput = {
    isListed: true,
  }

  if (filters.stateSlug || filters.citySlug) {
    where.city = {
      is: {
        ...(filters.citySlug ? { slug: filters.citySlug } : {}),
        ...(filters.stateSlug
          ? {
              state: {
                is: {
                  slug: filters.stateSlug,
                },
              },
            }
          : {}),
      },
    }
  }

  if (filters.categorySlug?.trim()) {
    where.specification = {
      is: {
        type: normalizeCarType(filters.categorySlug.trim()).label,
      },
    }
  }

  return where
}

async function getBrandCategory(createIfMissing = false): Promise<FilterCategoryRecord | null> {
  const category = await prisma.filterCategory.findFirst({
    where: {
      kind: BRAND_CATEGORY_KIND,
      isSystem: true,
    },
    include: filterCategoryWithOptions,
    orderBy: {
      createdAt: "asc",
    },
  })

  if (category || !createIfMissing) {
    return category
  }

  return prisma.filterCategory.create({
    data: {
      name: BRAND_CATEGORY_NAME,
      slug: BRAND_CATEGORY_SLUG,
      kind: BRAND_CATEGORY_KIND,
      isSystem: true,
      sortOrder: 0,
    },
    include: filterCategoryWithOptions,
  })
}

async function resolveManagedBrandName(rawBrand: string) {
  const brandCategory = await getBrandCategory(true)

  if (!brandCategory || brandCategory.options.length === 0) {
    throw new ApiError("Create at least one brand before saving cars.", 400)
  }

  const matchedBrand = brandCategory.options.find(
    (option) => option.name.toLowerCase() === rawBrand.trim().toLowerCase()
  )

  if (!matchedBrand) {
    throw new ApiError("Choose a saved brand from the Filters page before saving this car.", 400)
  }

  return matchedBrand.name
}

function handleCarWriteError(error: unknown): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    throw new ApiError("A car with this slug already exists.", 409)
  }

  throw error
}

const getCachedBrandOptions = unstable_cache(
  async () => {
    const brandCategory = await getBrandCategory(false)

    if (brandCategory && brandCategory.options.length > 0) {
      return brandCategory.options.map(mapFilterOption)
    }

    const brands = await prisma.car.findMany({
      where: {
        isListed: true,
      },
      select: {
        brand: true,
      },
      distinct: ["brand"],
      orderBy: {
        brand: "asc",
      },
    })

    return mapFallbackBrandOptions(brands.map((brand) => brand.brand))
  },
  ["public-brand-options"],
  { revalidate: 300, tags: [PUBLIC_BRANDS_TAG, PUBLIC_CARS_TAG] }
)

const getCachedCarPriceBounds = unstable_cache(
  async () => {
    const result = await prisma.car.aggregate({
      where: {
        isListed: true,
      },
      _min: {
        pricePerDay: true,
      },
      _max: {
        pricePerDay: true,
      },
    })

    const min = result._min.pricePerDay ?? 0
    const rawMax = result._max.pricePerDay ?? DEFAULT_PUBLIC_PRICE_MAX
    const max = rawMax <= min ? min + DEFAULT_PUBLIC_PRICE_MAX : rawMax

    return {
      min,
      max,
    }
  },
  ["public-car-price-bounds"],
  { revalidate: 300, tags: [PUBLIC_CARS_TAG] }
)

const getCachedLocationStates = unstable_cache(
  async () => getLocationStates(),
  ["public-location-states"],
  { revalidate: 300, tags: [PUBLIC_CARS_TAG] }
)

const getCachedPublicCars = unstable_cache(
  async () => {
    const cars = await prisma.car.findMany({
      where: {
        isListed: true,
      },
      select: carCardSelect,
      orderBy: publicCarOrderBy,
    })

    return cars.map(mapCarToCardData)
  },
  ["public-cars"],
  { revalidate: 300, tags: [PUBLIC_CARS_TAG, PUBLIC_BRANDS_TAG] }
)

const getCachedBestSellingCars = unstable_cache(
  async (limit: number) => {
    const listedCars = await prisma.car.findMany({
      where: {
        isListed: true,
      },
      select: {
        id: true,
      },
    })

    if (listedCars.length === 0) {
      return []
    }

    const paidBookings = await prisma.checkoutSession.groupBy({
      by: ["carId"],
      where: {
        status: "PAID",
        carId: {
          in: listedCars.map((car) => car.id),
        },
      },
      _count: {
        _all: true,
      },
      orderBy: [
        {
          _count: {
            carId: "desc",
          },
        },
        {
          carId: "asc",
        },
      ],
      take: limit,
    })

    if (paidBookings.length === 0) {
      return []
    }

    const cars = await prisma.car.findMany({
      where: {
        id: {
          in: paidBookings.map((booking) => booking.carId),
        },
        isListed: true,
      },
      select: carCardSelect,
    })

    return rankCarsByPaidBookings(
      cars.map(mapCarToCardData),
      paidBookings.map((booking) => ({
        carId: booking.carId,
        bookingCount: booking._count._all,
      }))
    )
  },
  ["best-selling-cars"],
  { revalidate: 300, tags: [PUBLIC_CARS_TAG] }
)

const getCachedCarBySlug = unstable_cache(
  async (slug: string) => {
    const car = await prisma.car.findFirst({
      where: {
        slug,
        isListed: true,
      },
      select: carDetailSelect,
    })

    if (!car) {
      return null
    }

    return mapCarToDetailData(car)
  },
  ["car-by-slug"],
  { revalidate: 300, tags: [PUBLIC_CARS_TAG, PUBLIC_BRANDS_TAG] }
)

const getCachedCarStructuredDataBySlug = unstable_cache(
  async (slug: string) => {
    const car = await prisma.car.findFirst({
      where: {
        slug,
        isListed: true,
      },
      select: carStructuredDataSelect,
    })

    if (!car) {
      return null
    }

    return mapCarToStructuredData(car)
  },
  ["car-structured-data-by-slug"],
  { revalidate: 300, tags: [PUBLIC_CARS_TAG] }
)

const getCachedCarDetailHrefBySlug = unstable_cache(
  async (slug: string) => {
    const car = await prisma.car.findFirst({
      where: {
        slug,
        isListed: true,
      },
      select: {
        slug: true,
        city: {
          select: {
            slug: true,
            state: {
              select: {
                slug: true,
              },
            },
          },
        },
        specification: {
          select: {
            type: true,
          },
        },
      },
    })

    if (!car) {
      return null
    }

    const carType = normalizeCarType(car.specification?.type)

    return getCarDetailHref({
      slug: car.slug,
      stateSlug: car.city.state.slug,
      citySlug: car.city.slug,
      categorySlug: carType.slug,
    })
  },
  ["car-detail-href-by-slug"],
  { revalidate: 300, tags: [PUBLIC_CARS_TAG] }
)

const getCachedRelatedCars = unstable_cache(
  async (slug: string, limit: number) => {
    const currentCar = await prisma.car.findFirst({
      where: {
        slug,
        isListed: true,
      },
      select: {
        brand: true,
        specification: {
          select: {
            type: true,
          },
        },
      },
    })

    if (!currentCar) {
      return []
    }

    const currentType = normalizeCarType(currentCar.specification?.type).label

    const cars = await prisma.car.findMany({
      where: {
        slug: {
          not: slug,
        },
        isListed: true,
        OR: [
          {
            specification: {
              is: {
                type: currentType,
              },
            },
          },
          {
            brand: currentCar.brand,
          },
        ],
      },
      select: carCardSelect,
      orderBy: publicCarOrderBy,
      take: limit,
    })

    return cars.map(mapCarToCardData)
  },
  ["related-cars"],
  { revalidate: 300, tags: [PUBLIC_CARS_TAG, PUBLIC_BRANDS_TAG] }
)

export async function getFilterCategories(): Promise<FilterCategoryData[]> {
  const categories = await prisma.filterCategory.findMany({
    include: filterCategoryWithOptions,
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  })

  return categories.map(mapFilterCategory)
}

export async function getManagedBrandFilterCategory(): Promise<FilterCategoryData> {
  const brandCategory = await getBrandCategory(true)

  if (!brandCategory) {
    throw new ApiError("Unable to load brand filters.", 500)
  }

  return mapFilterCategory(brandCategory)
}

export async function getBrandOptions(): Promise<FilterOptionData[]> {
  return getCachedBrandOptions()
}

export async function getCarPriceBounds() {
  return getCachedCarPriceBounds()
}

export async function getPublicCars(): Promise<CarCardData[]> {
  return getCachedPublicCars()
}

export async function getPublicCarsCatalogData(): Promise<PublicCarsCatalogData> {
  const [cars, brandOptions, priceBounds, locationStates] = await Promise.all([
    getCachedPublicCars(),
    getCachedBrandOptions(),
    getCachedCarPriceBounds(),
    getCachedLocationStates(),
  ])

  return {
    cars,
    brandOptions,
    carTypes: mapFixedCarTypes(),
    priceBounds,
    locationStates,
  }
}

export async function getPublicCarsPage(
  query: PublicCarsPageQuery = {}
): Promise<PaginatedResult<CarCardData>> {
  const { page, pageSize, skip, take } = resolvePagination(query.page, query.pageSize, {
    pageSize: DEFAULT_PUBLIC_PAGE_SIZE,
    maxPageSize: MAX_PUBLIC_PAGE_SIZE,
  })
  const where = buildPublicCarsWhere(query)
  const [cars, totalItems] = await prisma.$transaction([
    prisma.car.findMany({
      where,
      select: carCardSelect,
      orderBy: publicCarOrderBy,
      skip,
      take,
    }),
    prisma.car.count({ where }),
  ])

  return {
    items: cars.map(mapCarToCardData),
    pagination: createPaginationMeta(page, pageSize, totalItems),
  }
}

export async function getPublicCarsByHierarchy(query: PublicHierarchyCarsQuery = {}): Promise<CarCardData[]> {
  const cars = await prisma.car.findMany({
    where: buildPublicHierarchyCarsWhere(query),
    select: carCardSelect,
    orderBy: publicCarOrderBy,
  })

  return cars.map(mapCarToCardData)
}

export async function getPublicCarsByCitySlugs(citySlugs: string[], limit = 36): Promise<CarCardData[]> {
  const normalizedCitySlugs = Array.from(new Set(citySlugs.map((slug) => slug.trim()).filter(Boolean)))

  if (normalizedCitySlugs.length === 0) {
    return []
  }

  const cars = await prisma.car.findMany({
    where: {
      isListed: true,
      city: {
        is: {
          slug: {
            in: normalizedCitySlugs,
          },
        },
      },
    },
    select: carCardSelect,
    orderBy: publicCarOrderBy,
    take: limit,
  })

  return cars.map(mapCarToCardData)
}

export async function getBestSellingCars(limit = 4): Promise<CarCardData[]> {
  return getCachedBestSellingCars(limit)
}

export async function getCarBySlug(slug: string): Promise<CarDetailData | null> {
  return getCachedCarBySlug(slug)
}

export async function getCarStructuredDataBySlug(slug: string): Promise<CarStructuredData | null> {
  return getCachedCarStructuredDataBySlug(slug)
}

export async function getCarDetailHrefBySlug(slug: string): Promise<string | null> {
  return getCachedCarDetailHrefBySlug(slug)
}

export async function getRelatedCars(slug: string, limit = 4): Promise<CarCardData[]> {
  return getCachedRelatedCars(slug, limit)
}

export async function listAdminCars(query: AdminListQuery = {}): Promise<PaginatedResult<AdminCarListItem>> {
  const { page, pageSize, skip, take } = resolvePagination(query.page, query.pageSize, {
    pageSize: DEFAULT_ADMIN_PAGE_SIZE,
    maxPageSize: MAX_ADMIN_PAGE_SIZE,
  })
  const where = buildAdminCarWhere(query.search)
  const [cars, totalItems] = await prisma.$transaction([
    prisma.car.findMany({
      where,
      select: {
        id: true,
        slug: true,
        name: true,
        brand: true,
        year: true,
        isListed: true,
        featured: true,
        pricePerDay: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            images: true,
          },
        },
      },
      orderBy: [{ updatedAt: "desc" }],
      skip,
      take,
    }),
    prisma.car.count({ where }),
  ])

  return {
    items: cars.map((car) => ({
      id: car.id,
      slug: car.slug,
      name: sanitizePlainText(car.name),
      brand: sanitizePlainText(car.brand),
      year: car.year,
      isListed: car.isListed,
      featured: car.featured,
      pricePerDay: car.pricePerDay,
      imageCount: car._count.images,
      createdAt: car.createdAt.toISOString(),
      updatedAt: car.updatedAt.toISOString(),
    })),
    pagination: createPaginationMeta(page, pageSize, totalItems),
  }
}

export async function getAdminDashboardStats(): Promise<DashboardStats> {
  const [totalCars, featuredCars, brandCategory] = await Promise.all([
    prisma.car.count(),
    prisma.car.count({
      where: {
        featured: true,
      },
    }),
    getBrandCategory(true),
  ])

  return {
    totalCars,
    totalBrands: brandCategory?.options.length ?? 0,
    totalCarTypes: FIXED_CAR_TYPES.length,
    featuredCars,
  }
}

export async function getAdminCarFormData(carId: string): Promise<AdminCarFormData | null> {
  const car = await prisma.car.findUnique({
    where: {
      id: carId,
    },
    select: adminCarFormSelect,
  })

  if (!car) {
    return null
  }

  return mapAdminCarFormData(car)
}

function mapAdminCarFormData(car: AdminCarFormRecord): AdminCarFormData {
  return {
    id: car.id,
    slug: car.slug,
    name: sanitizePlainText(car.name),
    brand: sanitizePlainText(car.brand),
    year: car.year,
    stateId: car.city.stateId,
    cityId: car.city.id,
    isListed: car.isListed,
    featured: car.featured,
    pricePerDay: car.pricePerDay,
    oldPricePerDay: car.oldPricePerDay,
    pricePerWeek: mapPriceValue(car.pricePerWeek, car.pricePerDay * 7),
    oldPricePerWeek: car.oldPricePerWeek,
    pricePerMonth: mapPriceValue(car.pricePerMonth, car.pricePerDay * 30),
    oldPricePerMonth: car.oldPricePerMonth,
    description: sanitizeLongFormText(car.description),
    existingImages: car.images.map((image) => ({
      id: image.image?.id ?? image.imageId ?? image.id,
      url: image.image?.url ?? image.url,
      fileName: image.image?.fileName ?? image.fileName,
      altText: image.image?.altText ? sanitizePlainText(image.image.altText) : null,
    })),
    filterOptionIds: [],
    specification: {
      unlimitedMileage: car.specification?.unlimitedMileage ?? false,
      type: normalizeCarType(car.specification?.type).label,
      mileage: car.specification?.mileage ? sanitizePlainText(car.specification.mileage) : "",
      engineSize: car.specification?.engineSize ? sanitizePlainText(car.specification.engineSize) : "",
      fuelType: car.specification?.fuelType ? sanitizePlainText(car.specification.fuelType) : "",
      bluetooth: car.specification?.bluetooth ?? false,
      cruiseControl: car.specification?.cruiseControl ?? false,
      aux: car.specification?.aux ?? false,
      usb: car.specification?.usb ?? false,
      seatingCapacity: car.specification?.seatingCapacity ?? 5,
      luggage: car.specification?.luggage ?? 1,
      navigation: car.specification?.navigation ?? false,
      sunRoof: car.specification?.sunRoof ?? false,
      reverseCamera: car.specification?.reverseCamera ?? false,
      parkingSensor: car.specification?.parkingSensor ? sanitizePlainText(car.specification.parkingSensor) : "",
    },
    includes: {
      securityAmount: car.includes?.securityAmount ? sanitizePlainText(car.includes.securityAmount) : "",
      deliveryCharges: car.includes?.deliveryCharges ? sanitizePlainText(car.includes.deliveryCharges) : "",
      freeCancellation: car.includes?.freeCancellation ?? false,
      freeDelivery30Days: car.includes?.freeDelivery30Days ?? false,
      support24x7: car.includes?.support24x7 ?? false,
      paymentType: car.includes?.paymentType ? sanitizePlainText(car.includes.paymentType) : "",
    },
  }
}

export async function createCarRecord(input: CarPayloadInput) {
  const brandName = await resolveManagedBrandName(input.brand)
  const normalizedCarType = normalizeCarType(input.specification.type).label
  const location = await resolveCarLocation(input.stateId, input.cityId)
  const selectedImages = await resolveMediaImages(input.imageIds)

  try {
    return await prisma.car.create({
      data: {
        slug: input.slug,
        name: input.name,
        brand: brandName,
        year: input.year,
        cityId: location.cityId,
        isListed: input.isListed,
        featured: input.featured,
        pricePerDay: input.pricePerDay,
        oldPricePerDay: input.oldPricePerDay,
        pricePerWeek: input.pricePerWeek,
        oldPricePerWeek: input.oldPricePerWeek,
        pricePerMonth: input.pricePerMonth,
        oldPricePerMonth: input.oldPricePerMonth,
        description: input.description,
        images: {
          create: selectedImages.map((image, index) => ({
            imageId: image.id,
            url: normalizeMediaStorageUrl(image.url),
            fileName: image.fileName,
            sortOrder: index,
          })),
        },
        specification: {
          create: {
            ...input.specification,
            type: normalizedCarType,
          },
        },
        includes: {
          create: input.includes,
        },
      },
      select: {
        id: true,
        slug: true,
        isListed: true,
        featured: true,
      },
    })
  } catch (error) {
    handleCarWriteError(error)
  }
}

export async function updateCarRecord(carId: string, input: CarPayloadInput) {
  const existingCar = await prisma.car.findUnique({
    where: {
      id: carId,
    },
    select: {
      images: {
        select: {
          id: true,
          imageId: true,
          url: true,
          fileName: true,
          sortOrder: true,
        },
        orderBy: {
          sortOrder: "asc",
        },
      },
    },
  })

  if (!existingCar) {
    throw new ApiError("Car not found.", 404)
  }

  const brandName = await resolveManagedBrandName(input.brand)
  const normalizedCarType = normalizeCarType(input.specification.type).label
  const location = await resolveCarLocation(input.stateId, input.cityId)
  const selectedImages = await resolveMediaImages(input.imageIds)
  const selectedImageIds = new Set(selectedImages.map((image) => image.id))
  const existingImageMap = new Map(
    existingCar.images
      .filter((image) => image.imageId)
      .map((image) => [image.imageId as string, image])
  )
  const keptImages = existingCar.images.filter(
    (image) => image.imageId && selectedImageIds.has(image.imageId)
  )
  const deletedImages = existingCar.images.filter(
    (image) => !image.imageId || !selectedImageIds.has(image.imageId)
  )

  try {
    const updatedCar = await prisma.car.update({
      where: {
        id: carId,
      },
      data: {
        slug: input.slug,
        name: input.name,
        brand: brandName,
        year: input.year,
        cityId: location.cityId,
        isListed: input.isListed,
        featured: input.featured,
        pricePerDay: input.pricePerDay,
        oldPricePerDay: input.oldPricePerDay,
        pricePerWeek: input.pricePerWeek,
        oldPricePerWeek: input.oldPricePerWeek,
        pricePerMonth: input.pricePerMonth,
        oldPricePerMonth: input.oldPricePerMonth,
        description: input.description,
        images: {
          deleteMany: deletedImages.length
            ? {
                id: {
                  in: deletedImages.map((image) => image.id),
                },
              }
            : undefined,
          update: keptImages.map((image) => {
            const selectedIndex = selectedImages.findIndex((selectedImage) => selectedImage.id === image.imageId)
            const selectedImage = selectedImages[selectedIndex]

            if (!selectedImage) {
              throw new ApiError("One or more selected media items could not be found.", 400)
            }

            return {
              where: {
                id: image.id,
              },
              data: {
                imageId: selectedImage.id,
                url: normalizeMediaStorageUrl(selectedImage.url),
                fileName: selectedImage.fileName,
                sortOrder: selectedIndex,
              },
            }
          }),
          create: selectedImages.flatMap((image, index) =>
            existingImageMap.has(image.id)
              ? []
              : [
                  {
                    imageId: image.id,
                    url: normalizeMediaStorageUrl(image.url),
                    fileName: image.fileName,
                    sortOrder: index,
                  },
                ]
          ),
        },
        specification: {
          upsert: {
            create: {
              ...input.specification,
              type: normalizedCarType,
            },
            update: {
              ...input.specification,
              type: normalizedCarType,
            },
          },
        },
        includes: {
          upsert: {
            create: input.includes,
            update: input.includes,
          },
        },
      },
      select: {
        id: true,
        slug: true,
        name: true,
      },
    })

    return {
      car: updatedCar,
    }
  } catch (error) {
    handleCarWriteError(error)
  }
}

export async function deleteCarRecord(carId: string) {
  const car = await prisma.car.findUnique({
    where: {
      id: carId,
    },
    select: {
      id: true,
      slug: true,
      name: true,
    },
  })

  if (!car) {
    throw new ApiError("Car not found.", 404)
  }

  await prisma.car.delete({
    where: {
      id: carId,
    },
  })

  return {
    car: {
      id: car.id,
      slug: car.slug,
      name: car.name,
    },
  }
}

export async function createFilterCategory(_name?: string, _sortOrder = 0) {
  void _sortOrder
  throw new ApiError("Car types are fixed. Only brands can be managed from the admin filters page.", 405)
}

export async function createFilterOption(
  categoryId: string,
  name: string,
  sortOrder = 0,
  logoImageId?: string | null
) {
  const category = await prisma.filterCategory.findUnique({
    where: {
      id: categoryId,
    },
  })

  if (!category) {
    throw new ApiError("Filter category not found.", 404)
  }

  if (category.kind !== BRAND_CATEGORY_KIND) {
    throw new ApiError("Only car brands can be managed here.", 405)
  }

  const logoImage = logoImageId ? await getMediaImageById(logoImageId) : null

  try {
    return await prisma.filterOption.create({
      data: {
        categoryId,
        name,
        slug: slugify(name),
        logoImageId: logoImage?.id ?? null,
        logoUrl: logoImage?.url ? normalizeMediaStorageUrl(logoImage.url) : null,
        logoFileName: logoImage?.fileName ?? null,
        sortOrder,
      },
    })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new ApiError("This brand already exists.", 409)
    }

    throw error
  }
}

export async function deleteFilterCategory(categoryId: string) {
  const category = await prisma.filterCategory.findUnique({
    where: {
      id: categoryId,
    },
    select: {
      id: true,
      kind: true,
      isSystem: true,
      _count: {
        select: {
          options: true,
        },
      },
    },
  })

  if (!category) {
    throw new ApiError("Filter category not found.", 404)
  }

  if (category.kind === BRAND_CATEGORY_KIND || category.isSystem) {
    throw new ApiError("The brand filter is fixed and cannot be deleted.", 405)
  }

  if (category._count.options > 0) {
    throw new ApiError("Delete the options in this category before deleting the category itself.", 409)
  }

  await prisma.filterCategory.delete({
    where: {
      id: categoryId,
    },
  })
}

export async function deleteFilterOption(optionId: string) {
  const option = await prisma.filterOption.findUnique({
    where: {
      id: optionId,
    },
    select: {
      id: true,
      name: true,
      category: {
        select: {
          kind: true,
        },
      },
      _count: {
        select: {
          cars: true,
        },
      },
    },
  })

  if (!option) {
    throw new ApiError("Filter option not found.", 404)
  }

  if (option.category.kind === BRAND_CATEGORY_KIND) {
    const linkedCars = await prisma.car.count({
      where: {
        brand: option.name,
      },
    })

    if (linkedCars > 0) {
      throw new ApiError("This brand is assigned to existing cars. Reassign those cars before deleting it.", 409)
    }
  }

  if (option._count.cars > 0) {
    throw new ApiError("This filter option is assigned to cars. Remove those assignments before deleting it.", 409)
  }

  await prisma.filterOption.delete({
    where: {
      id: optionId,
    },
  })
}
