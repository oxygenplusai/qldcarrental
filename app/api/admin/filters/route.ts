import { handleApiError } from "@/lib/api"
import { requireAdmin } from "@/lib/auth/admin"
import { createFilterCategory, getFilterCategories } from "@/lib/services/cars"
import { filterCategorySchema } from "@/lib/validation/filters"

export async function GET() {
  try {
    await requireAdmin()
    const categories = await getFilterCategories()
    return Response.json({ categories })
  } catch (error) {
    return handleApiError(error, "Unable to load filters.")
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin()
    const body = await request.json()
    const input = filterCategorySchema.parse(body)
    const category = await createFilterCategory(input.name, input.sortOrder)

    return Response.json({ category }, { status: 201 })
  } catch (error) {
    return handleApiError(error, "Unable to create filter category.")
  }
}
