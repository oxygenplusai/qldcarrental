import { handleApiError } from "@/lib/api"
import { requireAdmin } from "@/lib/auth/admin"
import { deleteMediaImageRecord } from "@/lib/services/media"
import { deleteStoredImageFileByUrl } from "@/lib/uploads"

export const runtime = "nodejs"

interface MediaRouteContext {
  params: Promise<{
    id: string
  }>
}

export async function DELETE(_request: Request, context: MediaRouteContext) {
  try {
    await requireAdmin()
    const { id } = await context.params
    const deletedImage = await deleteMediaImageRecord(id)

    await deleteStoredImageFileByUrl(deletedImage.url, deletedImage.fileName)

    return Response.json({ success: true })
  } catch (error) {
    return handleApiError(error, "Unable to delete media item.")
  }
}

