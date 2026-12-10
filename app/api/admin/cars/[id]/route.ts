import { revalidateTag } from "next/cache"
import { handleApiError, jsonError } from "@/lib/api"
import { requireAdmin } from "@/lib/auth/admin"
import { PUBLIC_BRANDS_TAG, PUBLIC_CARS_TAG } from "@/lib/cache-tags"
import { getSecurityRequestContext, logSecurityEvent } from "@/lib/security-events"
import { carPayloadSchema } from "@/lib/validation/car"
import { deleteCarRecord, updateCarRecord } from "@/lib/services/cars"

export const runtime = "nodejs"

interface CarRouteContext {
  params: Promise<{
    id: string
  }>
}

export async function PUT(request: Request, context: CarRouteContext) {
  try {
    const admin = await requireAdmin()
    const requestContext = await getSecurityRequestContext(request)
    const { id } = await context.params
    const payload = carPayloadSchema.parse(await request.json())

    if (payload.imageIds.length === 0) {
      return jsonError("Select at least one image from the media library.", 400)
    }

    const result = await updateCarRecord(id, payload)

    revalidateTag(PUBLIC_CARS_TAG, "max")
    revalidateTag(PUBLIC_BRANDS_TAG, "max")

    logSecurityEvent({
      event: "admin_car_updated",
      actor: {
        adminId: admin.id,
        email: admin.email,
      },
      request: requestContext,
      details: {
        carId: result.car.id,
        carSlug: result.car.slug,
        listed: payload.isListed,
        featured: payload.featured,
        selectedImageCount: payload.imageIds.length,
      },
    })

    return Response.json({ success: true })
  } catch (error) {
    return handleApiError(error, "Unable to update car.")
  }
}

export async function DELETE(request: Request, context: CarRouteContext) {
  try {
    const admin = await requireAdmin()
    const { id } = await context.params
    const result = await deleteCarRecord(id)
    const requestContext = await getSecurityRequestContext(request, {
      method: "DELETE",
      path: `/api/admin/cars/${id}`,
    })

    revalidateTag(PUBLIC_CARS_TAG, "max")
    revalidateTag(PUBLIC_BRANDS_TAG, "max")

    logSecurityEvent({
      event: "admin_car_deleted",
      actor: {
        adminId: admin.id,
        email: admin.email,
      },
      request: requestContext,
      details: {
        carId: result.car.id,
        carSlug: result.car.slug,
      },
    })

    return Response.json({ success: true })
  } catch (error) {
    return handleApiError(error, "Unable to delete car.")
  }
}
