"use client"

import Image from "next/image"
import { useEffect, useMemo, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { MediaLibraryDialog } from "@/components/admin/media-library-dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { FIXED_CAR_TYPES } from "@/lib/car-types"
import { slugify } from "@/lib/slug"
import type { AdminCarFormData, FilterOptionData, LocationStateData, MediaImageData } from "@/lib/types"

interface CarFormProps {
  brandOptions: FilterOptionData[]
  locationStates: LocationStateData[]
  initialData?: AdminCarFormData | null
}

function createDefaultFormState(defaultBrand: string, locationStates: LocationStateData[]): AdminCarFormData {
  const defaultState = locationStates[0]
  const defaultCity = defaultState?.cities[0]

  return {
    id: "",
    slug: "",
    name: "",
    brand: defaultBrand,
    year: null,
    stateId: defaultState?.id ?? "",
    cityId: defaultCity?.id ?? "",
    isListed: true,
    featured: false,
    pricePerDay: 0,
    oldPricePerDay: null,
    pricePerWeek: 0,
    oldPricePerWeek: null,
    pricePerMonth: 0,
    oldPricePerMonth: null,
    description: "",
    existingImages: [],
    filterOptionIds: [],
      specification: {
        unlimitedMileage: false,
        type: FIXED_CAR_TYPES[0].label,
        mileage: "",
        engineSize: "",
        fuelType: "",
        bluetooth: false,
        cruiseControl: false,
      aux: false,
      usb: false,
      seatingCapacity: 5,
      luggage: 1,
      navigation: false,
      sunRoof: false,
      reverseCamera: false,
      parkingSensor: "",
    },
    includes: {
      securityAmount: "",
      deliveryCharges: "",
      freeCancellation: false,
      freeDelivery30Days: false,
      support24x7: false,
      paymentType: "",
    },
  }
}

export function CarForm({ brandOptions, locationStates, initialData }: CarFormProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState<AdminCarFormData>(() =>
    initialData ?? createDefaultFormState(brandOptions[0]?.name ?? "", locationStates)
  )
  const [existingImages, setExistingImages] = useState<MediaImageData[]>(initialData?.existingImages ?? [])
  const [isMediaDialogOpen, setIsMediaDialogOpen] = useState(false)

  const isEditing = Boolean(initialData)
  const endpoint = isEditing ? `/api/admin/cars/${initialData?.id}` : "/api/admin/cars"
  const method = isEditing ? "PUT" : "POST"

  const normalizedManagedBrands = useMemo(
    () => new Set(brandOptions.map((option) => option.name.toLowerCase())),
    [brandOptions]
  )
  const selectedState = useMemo(
    () => locationStates.find((state) => state.id === form.stateId) ?? null,
    [form.stateId, locationStates]
  )
  const availableCities = selectedState?.cities ?? []
  const isLegacyBrand = Boolean(form.brand) && !normalizedManagedBrands.has(form.brand.toLowerCase())
  const availableBrandOptions = useMemo(() => {
    const options = brandOptions.map((option) => ({
      ...option,
      label: option.name,
    }))

    if (!form.brand || !isLegacyBrand) {
      return options
    }

    return [
      {
        id: `legacy-${slugify(form.brand)}`,
        name: form.brand,
        slug: slugify(form.brand),
        label: `${form.brand} (legacy)`,
      },
      ...options,
    ]
  }, [brandOptions, form.brand, isLegacyBrand])
  const pricingFields = [
    { key: "pricePerDay", label: "Daily", value: form.pricePerDay },
    { key: "pricePerWeek", label: "Weekly", value: form.pricePerWeek },
    { key: "pricePerMonth", label: "Monthly", value: form.pricePerMonth },
  ] as const
  const oldPricingFields = [
    { key: "oldPricePerDay", label: "Daily Old Price", value: form.oldPricePerDay },
    { key: "oldPricePerWeek", label: "Weekly Old Price", value: form.oldPricePerWeek },
    { key: "oldPricePerMonth", label: "Monthly Old Price", value: form.oldPricePerMonth },
  ] as const
  useEffect(() => {
    if (locationStates.length === 0) {
      return
    }

    if (!selectedState) {
      const defaultState = locationStates[0]
      const defaultCity = defaultState?.cities[0]

      setForm((current) => ({
        ...current,
        stateId: defaultState?.id ?? "",
        cityId: defaultCity?.id ?? "",
      }))
      return
    }

    if (!availableCities.some((city) => city.id === form.cityId)) {
      setForm((current) => ({
        ...current,
        cityId: availableCities[0]?.id ?? "",
      }))
    }
  }, [availableCities, form.cityId, locationStates, selectedState])

  function updateField<Key extends keyof AdminCarFormData>(key: Key, value: AdminCarFormData[Key]) {
    setForm((current) => ({
      ...current,
      [key]: value,
    }))
  }

  function updateSpecification<Key extends keyof AdminCarFormData["specification"]>(
    key: Key,
    value: AdminCarFormData["specification"][Key]
  ) {
    setForm((current) => ({
      ...current,
      specification: {
        ...current.specification,
        [key]: value,
      },
    }))
  }

  function updateIncludes<Key extends keyof AdminCarFormData["includes"]>(
    key: Key,
    value: AdminCarFormData["includes"][Key]
  ) {
    setForm((current) => ({
      ...current,
      includes: {
        ...current.includes,
        [key]: value,
      },
    }))
  }

  function removeExistingImage(imageId: string) {
    setExistingImages((current) => current.filter((image) => image.id !== imageId))
  }

  function moveExistingImage(imageId: string, direction: "left" | "right") {
    setExistingImages((current) => {
      const index = current.findIndex((image) => image.id === imageId)

      if (index === -1) {
        return current
      }

      const nextIndex = direction === "left" ? index - 1 : index + 1

      if (nextIndex < 0 || nextIndex >= current.length) {
        return current
      }

      const updated = [...current]
      const [moved] = updated.splice(index, 1)
      updated.splice(nextIndex, 0, moved)
      return updated
    })
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    if (brandOptions.length === 0) {
      setError("Create at least one brand from the Filters page before saving a car.")
      return
    }

    if (locationStates.length === 0) {
      setError("Create at least one state and city from the Filters page before saving a car.")
      return
    }

    if (!form.stateId || !form.cityId) {
      setError("Choose a state and city before saving this car.")
      return
    }

    if (isLegacyBrand) {
      setError("Choose one of the managed brands before saving this car.")
      return
    }

    if (existingImages.length === 0) {
      setError("Select at least one image from the media library.")
      return
    }

    startTransition(async () => {
      const payload = {
        name: form.name,
        slug: form.slug,
        brand: form.brand,
        year: form.year === null ? null : Number(form.year),
        stateId: form.stateId,
        cityId: form.cityId,
        isListed: form.isListed,
        featured: form.featured,
        pricePerDay: Number(form.pricePerDay),
        oldPricePerDay: form.oldPricePerDay === null ? null : Number(form.oldPricePerDay),
        pricePerWeek: Number(form.pricePerWeek),
        oldPricePerWeek: form.oldPricePerWeek === null ? null : Number(form.oldPricePerWeek),
        pricePerMonth: Number(form.pricePerMonth),
        oldPricePerMonth: form.oldPricePerMonth === null ? null : Number(form.oldPricePerMonth),
        description: form.description,
        filterOptionIds: [],
        imageIds: existingImages.map((image) => image.id),
        specification: form.specification,
        includes: form.includes,
      }

      const response = await fetch(endpoint, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      })

      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null
        setError(data?.error || "Unable to save car.")
        return
      }

      router.push("/admin/cars")
      router.refresh()
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-gray-900">Basic Information</h2>
        <div
          className={`mt-5 rounded-2xl border p-5 ${
            form.isListed
              ? "border-emerald-200 bg-emerald-50/70"
              : "border-red-200 bg-red-50/80"
          }`}
        >
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gray-500">Availability Status</p>
              <h3 className="mt-2 text-xl font-black text-gray-900">
                {form.isListed ? "Listed and visible on the website" : "Delisted and hidden from the website"}
              </h3>
              <p className="mt-2 text-sm text-gray-600">
                {form.isListed
                  ? "Customers can see this car in listings, featured sections, filters, and on its direct public URL."
                  : "Customers cannot see this car anywhere public, including its direct URL, until you list it again."}
              </p>
            </div>

            <label className="inline-flex items-center gap-3 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-gray-900 shadow-sm">
              <input
                type="checkbox"
                checked={form.isListed}
                onChange={(event) => updateField("isListed", event.target.checked)}
                className="h-5 w-5 accent-car-yellow"
              />
              Listed on website
            </label>
          </div>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Car Name</label>
            <Input value={form.name} onChange={(event) => updateField("name", event.target.value)} required />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Slug</label>
            <Input
              value={form.slug}
              onChange={(event) => updateField("slug", event.target.value)}
              placeholder="Leave blank to generate from name"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Brand</label>
            <Select value={form.brand} onValueChange={(value) => updateField("brand", value)}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select a saved brand" />
              </SelectTrigger>
              <SelectContent>
                {availableBrandOptions.map((option) => (
                  <SelectItem key={option.id} value={option.name}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {brandOptions.length === 0 ? (
              <p className="text-sm text-amber-700">
                No brands exist yet. Add your brands from the Filters admin page first.
              </p>
            ) : null}
            {isLegacyBrand ? (
              <p className="text-sm text-amber-700">
                This car currently uses a legacy brand. Select one of the managed brands before saving.
              </p>
            ) : null}
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Model Year</label>
            <Input
              type="number"
              min={1900}
              max={2100}
              value={form.year ?? ""}
              onChange={(event) =>
                updateField("year", event.target.value ? Number(event.target.value) : null)
              }
              placeholder="2024"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">State</label>
            <Select value={form.stateId} onValueChange={(value) => updateField("stateId", value)}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select a state" />
              </SelectTrigger>
              <SelectContent>
                {locationStates.map((state) => (
                  <SelectItem key={state.id} value={state.id}>
                    {state.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {locationStates.length === 0 ? (
              <p className="text-sm text-amber-700">
                No states exist yet. Add your states and cities from the Filters admin page first.
              </p>
            ) : null}
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">City</label>
            <Select value={form.cityId} onValueChange={(value) => updateField("cityId", value)}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select a city" />
              </SelectTrigger>
              <SelectContent>
                {availableCities.map((city) => (
                  <SelectItem key={city.id} value={city.id}>
                    {city.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {locationStates.length > 0 && availableCities.length === 0 ? (
              <p className="text-sm text-amber-700">
                Add at least one city inside the selected state before saving a car.
              </p>
            ) : null}
          </div>
          <label className="mt-7 inline-flex items-center gap-2 text-sm font-medium text-gray-700">
            <input
              type="checkbox"
              checked={form.featured}
              onChange={(event) => updateField("featured", event.target.checked)}
            />
            Featured listing
          </label>
        </div>

        {!form.isListed && form.featured ? (
          <p className="mt-4 text-sm text-amber-700">
            This car is currently featured but delisted. It will stay hidden publicly until you list it again.
          </p>
        ) : null}

        <div className="mt-4 space-y-2">
          <label className="text-sm font-medium text-gray-700">Description</label>
          <Textarea
            value={form.description}
            onChange={(event) => updateField("description", event.target.value)}
            rows={6}
            required
          />
        </div>
      </section>

      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-gray-900">Pricing</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {pricingFields.map((field) => (
            <div key={field.key} className="space-y-2">
              <label className="text-sm font-medium text-gray-700">{field.label} Price</label>
              <Input
                type="number"
                min={0}
                value={field.value}
                onChange={(event) =>
                  updateField(field.key, Number(event.target.value) as AdminCarFormData[typeof field.key])
                }
                required
              />
            </div>
          ))}
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {oldPricingFields.map((field) => (
            <div key={field.key} className="space-y-2">
              <label className="text-sm font-medium text-gray-700">{field.label}</label>
              <Input
                type="number"
                min={0}
                value={field.value ?? ""}
                onChange={(event) =>
                  updateField(
                    field.key,
                    (event.target.value ? Number(event.target.value) : null) as AdminCarFormData[typeof field.key]
                  )
                }
              />
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-gray-900">Images</h2>
        <div className="mt-5 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <Button type="button" variant="outline" onClick={() => setIsMediaDialogOpen(true)}>
              Open Media Library
            </Button>
            <p className="text-sm text-gray-500">
              Upload new images or select existing library items. Drag-free ordering is controlled below.
            </p>
          </div>

          {existingImages.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {existingImages.map((image, index) => (
                <div key={image.id} className="rounded-xl border border-gray-200 p-3">
                  <div className="relative h-32 w-full overflow-hidden rounded-lg bg-gray-100">
                    <Image
                      src={image.url}
                      alt={image.altText || form.name || "Selected car image"}
                      fill
                      className="object-cover"
                      sizes="(max-width: 768px) 100vw, 320px"
                    />
                  </div>
                  <p className="mt-3 truncate text-sm font-medium text-gray-900">{image.fileName}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={index === 0}
                      onClick={() => moveExistingImage(image.id, "left")}
                    >
                      Move Left
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={index === existingImages.length - 1}
                      onClick={() => moveExistingImage(image.id, "right")}
                    >
                      Move Right
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="text-red-600"
                      onClick={() => removeExistingImage(image.id)}
                    >
                      Remove
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          {existingImages.length === 0 ? (
            <p className="text-sm text-amber-700">No images selected yet. Add at least one media item before saving this car.</p>
          ) : null}
        </div>
      </section>

      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-gray-900">Specifications</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Type</label>
            <Select
              value={form.specification.type}
              onValueChange={(value) => updateSpecification("type", value)}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select car type" />
              </SelectTrigger>
              <SelectContent>
                {FIXED_CAR_TYPES.map((type) => (
                  <SelectItem key={type.slug} value={type.label}>
                    {type.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-gray-500">Car type is fixed for the public sidebar and cannot be customized.</p>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Mileage</label>
            <Input
              value={form.specification.mileage}
              onChange={(event) => updateSpecification("mileage", event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Engine Size</label>
            <Input
              value={form.specification.engineSize}
              onChange={(event) => updateSpecification("engineSize", event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Fuel Type</label>
            <Input
              value={form.specification.fuelType}
              onChange={(event) => updateSpecification("fuelType", event.target.value)}
              placeholder="Petrol, Diesel, Hybrid, Electric"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Seating Capacity</label>
            <Input
              type="number"
              min={1}
              value={form.specification.seatingCapacity}
              onChange={(event) => updateSpecification("seatingCapacity", Number(event.target.value))}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Luggage</label>
            <Input
              type="number"
              min={0}
              value={form.specification.luggage}
              onChange={(event) => updateSpecification("luggage", Number(event.target.value))}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Parking Sensor</label>
            <Input
              value={form.specification.parkingSensor}
              onChange={(event) => updateSpecification("parkingSensor", event.target.value)}
            />
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["unlimitedMileage", "Unlimited Mileage"],
            ["bluetooth", "Bluetooth"],
            ["cruiseControl", "Cruise Control"],
            ["aux", "AUX"],
            ["usb", "USB"],
            ["navigation", "Navigation"],
            ["sunRoof", "Sun Roof"],
            ["reverseCamera", "Reverse Camera"],
          ].map(([key, label]) => (
            <label key={key} className="inline-flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={Boolean(form.specification[key as keyof typeof form.specification])}
                onChange={(event) =>
                  updateSpecification(
                    key as keyof typeof form.specification,
                    event.target.checked as never
                  )
                }
              />
              {label}
            </label>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-gray-900">Included Details</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Security Amount</label>
            <Input
              value={form.includes.securityAmount}
              onChange={(event) => updateIncludes("securityAmount", event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Delivery Charges</label>
            <Input
              value={form.includes.deliveryCharges}
              onChange={(event) => updateIncludes("deliveryCharges", event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Payment Type</label>
            <Input
              value={form.includes.paymentType}
              onChange={(event) => updateIncludes("paymentType", event.target.value)}
            />
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ["freeCancellation", "Free Cancellation"],
            ["freeDelivery30Days", "Free Delivery 30+ Days"],
            ["support24x7", "24/7 Support"],
          ].map(([key, label]) => (
            <label key={key} className="inline-flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={Boolean(form.includes[key as keyof typeof form.includes])}
                onChange={(event) =>
                  updateIncludes(key as keyof typeof form.includes, event.target.checked as never)
                }
              />
              {label}
            </label>
          ))}
        </div>
      </section>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <MediaLibraryDialog
        open={isMediaDialogOpen}
        onOpenChange={setIsMediaDialogOpen}
        mode="multiple"
        title="Choose Car Images"
        description="Upload new media or select reusable images from the shared library. The selected order here becomes the gallery order."
        selectedImages={existingImages}
        confirmLabel="Use Selected Images"
        onConfirmSelection={(images) => setExistingImages(images)}
      />

      <div className="flex items-center gap-3">
        <Button
          type="submit"
          className="bg-car-yellow hover:bg-car-red text-white"
          disabled={
            isPending ||
            brandOptions.length === 0 ||
            locationStates.length === 0 ||
            availableCities.length === 0 ||
            isLegacyBrand ||
            existingImages.length === 0
          }
        >
          {isPending ? "Saving..." : isEditing ? "Update Car" : "Create Car"}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.push("/admin/cars")}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
