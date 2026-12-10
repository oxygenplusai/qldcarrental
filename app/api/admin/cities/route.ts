import { handleApiError } from "@/lib/api"
import { requireAdmin } from "@/lib/auth/admin"
import { createLocationCityRecord } from "@/lib/services/locations"
import { locationCitySchema } from "@/lib/validation/locations"

export const runtime = "nodejs"

export async function POST(request: Request) {
  try {
    await requireAdmin()
    const body = await request.json()
    const input = locationCitySchema.parse(body)
    const city = await createLocationCityRecord(input.stateId, input.name)

    return Response.json({ city }, { status: 201 })
  } catch (error) {
    return handleApiError(error, "Unable to create city.")
  }
}
