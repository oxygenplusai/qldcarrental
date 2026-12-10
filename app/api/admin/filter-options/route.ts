import { revalidateTag } from "next/cache"
import { handleApiError } from "@/lib/api"
import { requireAdmin } from "@/lib/auth/admin"
import { PUBLIC_BRANDS_TAG, PUBLIC_CARS_TAG } from "@/lib/cache-tags"
import { createFilterOption } from "@/lib/services/cars"
import { filterOptionSchema } from "@/lib/validation/filters"

export const runtime = "nodejs"

export async function POST(request: Request) {
  try {
    await requireAdmin()
    const input = filterOptionSchema.parse(await request.json())
    const option = await createFilterOption(
      input.categoryId,
      input.name,
      input.sortOrder,
      input.logoImageId ?? null
    )
    revalidateTag(PUBLIC_BRANDS_TAG, "max")
    revalidateTag(PUBLIC_CARS_TAG, "max")

    return Response.json({ option }, { status: 201 })
  } catch (error) {
    return handleApiError(error, "Unable to create filter option.")
  }
}
