import { FilterManager } from "@/components/admin/filter-manager"
import { getManagedBrandFilterCategory } from "@/lib/services/cars"
import { getLocationStates } from "@/lib/services/locations"

export default async function AdminFiltersPage() {
  const [brandCategory, locationStates] = await Promise.all([
    getManagedBrandFilterCategory(),
    getLocationStates(),
  ])

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-black text-gray-900">Filters</h2>
        <p className="mt-2 text-sm text-gray-500">Car types are fixed. Manage the brands, optional reusable brand logos, and rental locations used in the public site and admin car form.</p>
      </div>

      <FilterManager brandCategory={brandCategory} locationStates={locationStates} />
    </div>
  )
}
