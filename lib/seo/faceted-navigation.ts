import type { Metadata } from "next"
import { buildSocialMetadata } from "@/lib/seo/metadata"

type MetadataSearchParams = Record<string, string | string[] | undefined>

const FILTER_KEYS = ["brand", "type", "category", "minPrice", "maxPrice"] as const

type FilterKey = (typeof FILTER_KEYS)[number]

function normalizeFilterKey(key: FilterKey) {
  return key === "category" ? "type" : key
}

function hasValue(value: string | string[] | undefined) {
  if (Array.isArray(value)) {
    return value.some((item) => item.trim().length > 0)
  }

  return typeof value === "string" && value.trim().length > 0
}

export function countActiveFilterParams(searchParams: MetadataSearchParams) {
  const activeKeys = new Set<string>()

  for (const key of FILTER_KEYS) {
    if (hasValue(searchParams[key])) {
      activeKeys.add(normalizeFilterKey(key))
    }
  }

  return activeKeys.size
}

export function countActiveFilterParamsFromState(input: {
  selectedBrandSlugs: string[]
  selectedCarTypeSlug: string | null
  minPrice: number
  maxPrice: number
  defaultMinPrice: number
  defaultMaxPrice: number
}) {
  let activeCount = 0

  if (input.selectedBrandSlugs.length > 0) {
    activeCount += 1
  }

  if (input.selectedCarTypeSlug) {
    activeCount += 1
  }

  if (input.minPrice > input.defaultMinPrice) {
    activeCount += 1
  }

  if (input.maxPrice < input.defaultMaxPrice) {
    activeCount += 1
  }

  return activeCount
}

export function buildFacetedListingMetadata(input: {
  pathname: string
  title: string
  description: string
  searchParams?: MetadataSearchParams
}): Metadata {
  const activeFilterCount = countActiveFilterParams(input.searchParams ?? {})

  return {
    title: input.title,
    description: input.description,
    ...buildSocialMetadata({
      title: input.title,
      description: input.description,
      path: input.pathname,
    }),
    robots:
      activeFilterCount > 2
        ? {
            index: false,
            follow: true,
          }
        : undefined,
  }
}

export function getFacetedHeadDirectives(pathname: string, activeFilterCount: number) {
  return {
    canonicalPath: pathname,
    shouldNoindex: activeFilterCount > 2,
  }
}
