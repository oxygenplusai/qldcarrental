import { handleApiError } from "@/lib/api"
import { clearAdminSession } from "@/lib/auth/admin"

export async function POST() {
  try {
    await clearAdminSession()

    return Response.json({ success: true })
  } catch (error) {
    return handleApiError(error, "Unable to sign out.")
  }
}
