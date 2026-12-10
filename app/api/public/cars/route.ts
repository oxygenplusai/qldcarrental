import { handleApiError } from "@/lib/api"
import { getPublicCarsCatalogData, getPublicCarsPage } from "@/lib/services/cars"

export const runtime = "nodejs"

const CACHE_CONTROL_HEADER = "public, max-age=60, s-maxage=300, stale-while-revalidate=86400"

export async function GET(request: Request) {
  try {
    const searchParams = new URL(request.url).searchParams
    const hasPaginatedQuery =
      ["page", "pageSize", "brand", "type", "minPrice", "maxPrice", "featured"].some((key) => searchParams.has(key))

    const data = hasPaginatedQuery
      ? await getPublicCarsPage({
          page: searchParams.get("page") ? Number(searchParams.get("page")) : undefined,
          pageSize: searchParams.get("pageSize") ? Number(searchParams.get("pageSize")) : undefined,
          brand: searchParams.get("brand") ?? undefined,
          type: searchParams.get("type") ?? undefined,
          minPrice: searchParams.get("minPrice") ? Number(searchParams.get("minPrice")) : undefined,
          maxPrice: searchParams.get("maxPrice") ? Number(searchParams.get("maxPrice")) : undefined,
          featured:
            searchParams.get("featured") === "true"
              ? true
              : searchParams.get("featured") === "false"
                ? false
                : undefined,
        })
      : await getPublicCarsCatalogData()

    return Response.json(data, {
      headers: {
        "Cache-Control": CACHE_CONTROL_HEADER,
      },
    })
  } catch (error) {
    return handleApiError(error, "Unable to load rental cars right now.")
  }
}
