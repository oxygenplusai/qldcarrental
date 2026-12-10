import { SiteSettingsForm } from "@/components/admin/site-settings-form"
import { getAdminSiteSettings } from "@/lib/services/site-settings"

export default async function AdminSettingsPage() {
  const settings = await getAdminSiteSettings()

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-black text-gray-900">Settings</h2>
        <p className="mt-2 text-sm text-gray-500">Manage global website content that is shared across public pages.</p>
      </div>

      <SiteSettingsForm initialSettings={settings} />
    </div>
  )
}
