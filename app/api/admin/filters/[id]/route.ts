import { handleApiError } from "@/lib/api"
import { requireAdmin } from "@/lib/auth/admin"
import { deleteFilterCategory } from "@/lib/services/cars"

interface FilterCategoryRouteContext {
  params: Promise<{
    id: string
  }>
}

export async function DELETE(_request: Request, context: FilterCategoryRouteContext) {
  try {
    await requireAdmin()
    const { id } = await context.params
    await deleteFilterCategory(id)

    return Response.json({ success: true })
  } catch (error) {
    return handleApiError(error, "Unable to delete filter category.")
  }
}
