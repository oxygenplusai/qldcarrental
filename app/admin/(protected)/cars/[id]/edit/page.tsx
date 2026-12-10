import { notFound } from "next/navigation"
import { CarForm } from "@/components/admin/car-form"
import { getAdminCarFormData, getManagedBrandFilterCategory } from "@/lib/services/cars"
import { getLocationStates } from "@/lib/services/locations"

interface AdminEditCarPageProps {
  params: Promise<{
    id: string
  }>
}

export default async function AdminEditCarPage({ params }: AdminEditCarPageProps) {
  const { id } = await params
  const [initialData, brandCategory, locationStates] = await Promise.all([
    getAdminCarFormData(id),
    getManagedBrandFilterCategory(),
    getLocationStates(),
  ])

  if (!initialData) {
    notFound()
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-black text-gray-900">Edit Car</h2>
        <p className="mt-2 text-sm text-gray-500">Update listing data, pricing, location, images, brand, fixed car type, and whether the car is publicly listed.</p>
      </div>

      <CarForm brandOptions={brandCategory.options} locationStates={locationStates} initialData={initialData} />
    </div>
  )
}
