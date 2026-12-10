import { revalidatePath, revalidateTag } from "next/cache"
import { handleApiError } from "@/lib/api"
import { requireAdmin } from "@/lib/auth/admin"
import { PUBLIC_SITE_SETTINGS_TAG } from "@/lib/cache-tags"
import { getSecurityRequestContext, logSecurityEvent } from "@/lib/security-events"
import { updateHomepageHeroSettings } from "@/lib/services/site-settings"
import { heroSettingsPayloadSchema } from "@/lib/validation/site-settings"

export const runtime = "nodejs"

export async function PUT(request: Request) {
  try {
    const admin = await requireAdmin()
    const requestContext = await getSecurityRequestContext(request)
    const payload = heroSettingsPayloadSchema.parse(await request.json())
    const settings = await updateHomepageHeroSettings({
      heroImageId: payload.heroImageId ?? null,
      heroHeading: payload.heroHeading ?? null,
      heroSubheading: payload.heroSubheading ?? null,
    })

    revalidateTag(PUBLIC_SITE_SETTINGS_TAG, "max")
    revalidatePath("/")

    logSecurityEvent({
      event: "admin_site_settings_updated",
      actor: {
        adminId: admin.id,
        email: admin.email,
      },
      request: requestContext,
      details: {
        setting: "homepage.hero",
        heroImageId: settings.heroImage?.id ?? null,
        heroCopyUpdated: true,
      },
    })

    return Response.json({ success: true, settings })
  } catch (error) {
    return handleApiError(error, "Unable to update hero settings.")
  }
}
