import type { FixedCarType } from "@/lib/car-types"
import type { AdminRole, FilterCategoryKind } from "@prisma/client"

export interface PaginationMeta {
  page: number
  pageSize: number
  totalItems: number
  totalPages: number
  hasNextPage: boolean
  hasPreviousPage: boolean
}

export interface PaginatedResult<T> {
  items: T[]
  pagination: PaginationMeta
}

export interface AdminIdentity {
  id: string
  name: string
  email: string
  role: AdminRole
}

export interface LocationCityData {
  id: string
  stateId: string
  name: string
  slug: string
}

export interface LocationStateData {
  id: string
  name: string
  slug: string
  cities: LocationCityData[]
}

export interface MediaImageData {
  id: string
  url: string
  fileName: string
  altText: string | null
}

export interface AdminMediaItem extends MediaImageData {
  mimeType: string
  size: number
  createdAt: string
  usage: {
    cars: number
    blogPosts: number
    brandLogos: number
    settings: number
    total: number
  }
}

export interface SiteSettingsData {
  heroImage: MediaImageData | null
  heroHeading: string
  heroSubheading: string
}

export interface CarCardData {
  id: string
  slug: string
  name: string
  brand: string
  category: string
  categorySlug: string
  image: string
  featured: boolean
  stateName: string
  stateSlug: string
  cityName: string
  citySlug: string
  detailHref: string
  updatedAt: string
  prices: {
    monthly: { old: number; new: number }
    weekly: { old: number; new: number }
    daily: { old: number; new: number }
  }
}

export interface CarDetailData extends CarCardData {
  description: string
  images: Array<{
    id: string
    url: string
  }>
  specs: {
    unlimitedMileage: string
    type: string
    mileage: string
    engineSize: string
    fuelType: string
    bluetooth: string
    cruiseControl: string
    aux: string
    usb: string
    seatingCapacity: string
    luggage: string
    navigation: string
    sunRoof: string
    reverseCamera: string
    parkingSensor: string
  }
  includes: {
    securityAmount: string
    deliveryCharges: string
    freeCancellation: string
    freeDelivery30Days: string
    support24x7: string
    paymentType: string
  }
}

export interface FilterOptionData {
  id: string
  name: string
  slug: string
  logoUrl?: string | null
  logoImage?: MediaImageData | null
}

export interface FixedCarTypeData {
  slug: string
  label: string
  icon: FixedCarType["icon"]
}

export interface PriceBounds {
  min: number
  max: number
}

export interface FilterCategoryData {
  id: string
  name: string
  slug: string
  kind: FilterCategoryKind
  isSystem: boolean
  options: FilterOptionData[]
}

export interface AdminCarListItem {
  id: string
  slug: string
  name: string
  brand: string
  year: number | null
  isListed: boolean
  featured: boolean
  pricePerDay: number
  imageCount: number
  createdAt: string
  updatedAt: string
}

export interface CouponAdminCarData {
  id: string
  name: string
  brand: string
  isListed: boolean
}

export interface AdminCouponData {
  id: string
  code: string
  discountType: "PERCENTAGE" | "FIXED_AMOUNT"
  percentageOffBasisPoints: number | null
  fixedAmountCents: number | null
  usageLimit: number | null
  remainingUses: number | null
  redeemedUses: number
  reservedUses: number
  minimumRentalDays: number | null
  startsOn: string | null
  expiresOn: string | null
  isActive: boolean
  archivedAt: string | null
  excludedCarIds: string[]
  createdAt: string
}

export interface AdminCarFormData {
  id: string
  slug: string
  name: string
  brand: string
  year: number | null
  stateId: string
  cityId: string
  isListed: boolean
  featured: boolean
  pricePerDay: number
  oldPricePerDay: number | null
  pricePerWeek: number
  oldPricePerWeek: number | null
  pricePerMonth: number
  oldPricePerMonth: number | null
  description: string
  existingImages: MediaImageData[]
  filterOptionIds: string[]
  specification: {
    unlimitedMileage: boolean
    type: string
    mileage: string
    engineSize: string
    fuelType: string
    bluetooth: boolean
    cruiseControl: boolean
    aux: boolean
    usb: boolean
    seatingCapacity: number
    luggage: number
    navigation: boolean
    sunRoof: boolean
    reverseCamera: boolean
    parkingSensor: string
  }
  includes: {
    securityAmount: string
    deliveryCharges: string
    freeCancellation: boolean
    freeDelivery30Days: boolean
    support24x7: boolean
    paymentType: string
  }
}

export interface DashboardStats {
  totalCars: number
  totalBrands: number
  totalCarTypes: number
  featuredCars: number
}

export interface BlogPostCardData {
  id: string
  slug: string
  title: string
  excerpt: string
  featuredImageUrl: string
  publishedAt: string
  updatedAt: string
}

export interface BlogPostDetailData extends BlogPostCardData {
  content: string
  updatedAt: string
}

export interface AdminBlogListItem {
  id: string
  slug: string
  title: string
  excerpt: string
  featuredImageUrl: string
  createdAt: string
  updatedAt: string
}

export interface AdminBlogFormData {
  id: string
  slug: string
  title: string
  excerpt: string
  content: string
  featuredImage: MediaImageData | null
}

export interface PublicCarsCatalogData {
  cars: CarCardData[]
  brandOptions: FilterOptionData[]
  carTypes: FixedCarTypeData[]
  priceBounds: PriceBounds
  locationStates: LocationStateData[]
}
