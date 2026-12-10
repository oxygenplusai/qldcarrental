import { revalidateTag } from "next/cache"
import { handleApiError, jsonError } from "@/lib/api"
import { requireAdmin } from "@/lib/auth/admin"
import { PUBLIC_BRANDS_TAG, PUBLIC_CARS_TAG } from "@/lib/cache-tags"
import { getSecurityRequestContext, logSecurityEvent } from "@/lib/security-events"
import { carPayloadSchema } from "@/lib/validation/car"
import { createCarRecord, listAdminCars } from "@/lib/services/cars"

export const runtime = "nodejs"

export async function GET(request: Request) {
  try {
    await requireAdmin()
    const { searchParams } = new URL(request.url)
    const result = await listAdminCars({
      page: searchParams.get("page") ? Number(searchParams.get("page")) : undefined,
      pageSize: searchParams.get("pageSize") ? Number(searchParams.get("pageSize")) : undefined,
      search: searchParams.get("search") ?? undefined,
    })

    return Response.json({ cars: result.items, pagination: result.pagination })
  } catch (error) {
    return handleApiError(error, "Unable to load cars.")
  }
}

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin()
    const requestContext = await getSecurityRequestContext(request)
    const payload = carPayloadSchema.parse(await request.json())

    if (payload.imageIds.length === 0) {
      return jsonError("Select at least one image from the media library.", 400)
    }

    const createdCar = await createCarRecord(payload)
    revalidateTag(PUBLIC_CARS_TAG, "max")
    revalidateTag(PUBLIC_BRANDS_TAG, "max")

    logSecurityEvent({
      event: "admin_car_created",
      actor: {
        adminId: admin.id,
        email: admin.email,
      },
      request: requestContext,
      details: {
        carId: createdCar.id,
        carSlug: createdCar.slug,
        listed: createdCar.isListed,
        featured: createdCar.featured,
        selectedImageCount: payload.imageIds.length,
      },
    })

    return Response.json({ success: true }, { status: 201 })
  } catch (error) {
    return handleApiError(error, "Unable to create car.")
  }
}
