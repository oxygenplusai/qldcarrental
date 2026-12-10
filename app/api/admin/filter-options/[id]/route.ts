import { revalidateTag } from "next/cache"
import { handleApiError } from "@/lib/api"
import { requireAdmin } from "@/lib/auth/admin"
import { PUBLIC_BRANDS_TAG, PUBLIC_CARS_TAG } from "@/lib/cache-tags"
import { deleteFilterOption } from "@/lib/services/cars"

export const runtime = "nodejs"

interface FilterOptionRouteContext {
  params: Promise<{
    id: string
  }>
}

export async function DELETE(_request: Request, context: FilterOptionRouteContext) {
  try {
    await requireAdmin()
    const { id } = await context.params
    await deleteFilterOption(id)

    revalidateTag(PUBLIC_BRANDS_TAG, "max")
    revalidateTag(PUBLIC_CARS_TAG, "max")

    return Response.json({ success: true })
  } catch (error) {
    return handleApiError(error, "Unable to delete filter option.")
  }
}
