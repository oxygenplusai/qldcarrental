import { CarForm } from "@/components/admin/car-form"
import { getManagedBrandFilterCategory } from "@/lib/services/cars"
import { getLocationStates } from "@/lib/services/locations"

export default async function AdminNewCarPage() {
  const [brandCategory, locationStates] = await Promise.all([
    getManagedBrandFilterCategory(),
    getLocationStates(),
  ])

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-black text-gray-900">Create Car</h2>
        <p className="mt-2 text-sm text-gray-500">Add a new rental listing with reusable media library images, pricing, managed location, fixed car type, brand, and listing status.</p>
      </div>

      <CarForm brandOptions={brandCategory.options} locationStates={locationStates} />
    </div>
  )
}
