import { handleApiError } from "@/lib/api"
import { requireAdmin } from "@/lib/auth/admin"
import { deleteLocationStateRecord } from "@/lib/services/locations"

export const runtime = "nodejs"

interface StateRouteContext {
  params: Promise<{
    id: string
  }>
}

export async function DELETE(_request: Request, context: StateRouteContext) {
  try {
    await requireAdmin()
    const { id } = await context.params
    await deleteLocationStateRecord(id)

    return Response.json({ success: true })
  } catch (error) {
    return handleApiError(error, "Unable to delete state.")
  }
}
