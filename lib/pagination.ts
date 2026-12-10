import type { PaginationMeta } from "@/lib/types"

export const DEFAULT_ADMIN_PAGE_SIZE = 50
export const MAX_ADMIN_PAGE_SIZE = 100
export const DEFAULT_PUBLIC_PAGE_SIZE = 24
export const MAX_PUBLIC_PAGE_SIZE = 60

function normalizePositiveInteger(value: number, fallback: number) {
  if (!Number.isFinite(value) || value < 1) {
    return fallback
  }

  return Math.floor(value)
}

export function resolvePagination(
  pageValue: string | number | null | undefined,
  pageSizeValue: string | number | null | undefined,
  defaults: { pageSize: number; maxPageSize: number }
) {
  const parsedPage =
    typeof pageValue === "number"
      ? pageValue
      : typeof pageValue === "string"
        ? Number.parseInt(pageValue, 10)
        : NaN
  const parsedPageSize =
    typeof pageSizeValue === "number"
      ? pageSizeValue
      : typeof pageSizeValue === "string"
        ? Number.parseInt(pageSizeValue, 10)
        : NaN

  const page = normalizePositiveInteger(parsedPage, 1)
  const pageSize = Math.min(
    defaults.maxPageSize,
    normalizePositiveInteger(parsedPageSize, defaults.pageSize)
  )

  return {
    page,
    pageSize,
    skip: (page - 1) * pageSize,
    take: pageSize,
  }
}

export function createPaginationMeta(
  page: number,
  pageSize: number,
  totalItems: number
): PaginationMeta {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))

  return {
    page,
    pageSize,
    totalItems,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
  }
}
