import { handleApiError } from "@/lib/api"
import { requireAdmin } from "@/lib/auth/admin"
import { createLocationStateRecord } from "@/lib/services/locations"
import { locationStateSchema } from "@/lib/validation/locations"

export const runtime = "nodejs"

export async function POST(request: Request) {
  try {
    await requireAdmin()
    const body = await request.json()
    const input = locationStateSchema.parse(body)
    const state = await createLocationStateRecord(input.name)

    return Response.json({ state }, { status: 201 })
  } catch (error) {
    return handleApiError(error, "Unable to create state.")
  }
}
