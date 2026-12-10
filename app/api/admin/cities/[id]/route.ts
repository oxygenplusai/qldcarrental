import { handleApiError } from "@/lib/api"
import { requireAdmin } from "@/lib/auth/admin"
import { deleteLocationCityRecord } from "@/lib/services/locations"

export const runtime = "nodejs"

interface CityRouteContext {
  params: Promise<{
    id: string
  }>
}

export async function DELETE(_request: Request, context: CityRouteContext) {
  try {
    await requireAdmin()
    const { id } = await context.params
    await deleteLocationCityRecord(id)

    return Response.json({ success: true })
  } catch (error) {
    return handleApiError(error, "Unable to delete city.")
  }
}
