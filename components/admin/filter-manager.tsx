"use client"

import { useEffect, useMemo, useState, useTransition } from "react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { CarTypeIcon } from "@/components/car-type-icon"
import { MediaLibraryDialog } from "@/components/admin/media-library-dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { FIXED_CAR_TYPES } from "@/lib/car-types"
import type { FilterCategoryData, LocationStateData, MediaImageData } from "@/lib/types"

interface FilterManagerProps {
  brandCategory: FilterCategoryData
  locationStates: LocationStateData[]
}

export function FilterManager({ brandCategory, locationStates }: FilterManagerProps) {
  const router = useRouter()
  const [brandName, setBrandName] = useState("")
  const [brandLogo, setBrandLogo] = useState<MediaImageData | null>(null)
  const [stateName, setStateName] = useState("")
  const [selectedStateId, setSelectedStateId] = useState(locationStates[0]?.id ?? "")
  const [cityName, setCityName] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  const [isMediaDialogOpen, setIsMediaDialogOpen] = useState(false)

  const selectedState = useMemo(
    () => locationStates.find((state) => state.id === selectedStateId) ?? locationStates[0] ?? null,
    [locationStates, selectedStateId]
  )

  useEffect(() => {
    if (!selectedState && locationStates[0]) {
      setSelectedStateId(locationStates[0].id)
    }
  }, [locationStates, selectedState])

  async function createOption() {
    setError(null)
    setMessage(null)

    const response = await fetch("/api/admin/filter-options", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        categoryId: brandCategory.id,
        name: brandName,
        logoImageId: brandLogo?.id ?? null,
      }),
    })

    if (!response.ok) {
      const data = (await response.json().catch(() => null)) as { error?: string } | null
      setError(data?.error || "Unable to create brand.")
      return
    }

    setBrandName("")
    setBrandLogo(null)
    setMessage("Brand created.")
    router.refresh()
  }

  async function removeOption(optionId: string) {
    setError(null)
    setMessage(null)

    const response = await fetch(`/api/admin/filter-options/${optionId}`, {
      method: "DELETE",
    })

    if (!response.ok) {
      const data = (await response.json().catch(() => null)) as { error?: string } | null
      setError(data?.error || "Unable to delete brand.")
      return
    }

    setMessage("Brand deleted.")
    router.refresh()
  }

  async function createState() {
    setError(null)
    setMessage(null)

    const response = await fetch("/api/admin/states", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: stateName,
      }),
    })

    if (!response.ok) {
      const data = (await response.json().catch(() => null)) as { error?: string } | null
      setError(data?.error || "Unable to create state.")
      return
    }

    setStateName("")
    setMessage("State created.")
    router.refresh()
  }

  async function createCity() {
    if (!selectedStateId) {
      setError("Select a state before adding a city.")
      return
    }

    setError(null)
    setMessage(null)

    const response = await fetch("/api/admin/cities", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        stateId: selectedStateId,
        name: cityName,
      }),
    })

    if (!response.ok) {
      const data = (await response.json().catch(() => null)) as { error?: string } | null
      setError(data?.error || "Unable to create city.")
      return
    }

    setCityName("")
    setMessage("City created.")
    router.refresh()
  }

  async function removeState(stateId: string) {
    setError(null)
    setMessage(null)

    const response = await fetch(`/api/admin/states/${stateId}`, {
      method: "DELETE",
    })

    if (!response.ok) {
      const data = (await response.json().catch(() => null)) as { error?: string } | null
      setError(data?.error || "Unable to delete state.")
      return
    }

    setMessage("State deleted.")
    router.refresh()
  }

  async function removeCity(cityId: string) {
    setError(null)
    setMessage(null)

    const response = await fetch(`/api/admin/cities/${cityId}`, {
      method: "DELETE",
    })

    if (!response.ok) {
      const data = (await response.json().catch(() => null)) as { error?: string } | null
      setError(data?.error || "Unable to delete city.")
      return
    }

    setMessage("City deleted.")
    router.refresh()
  }

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-gray-900">Fixed Car Types</h2>
        <p className="mt-1 text-sm text-gray-500">
          These sidebar options are fixed across the site and cannot be edited by admin.
        </p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {FIXED_CAR_TYPES.map((type) => (
            <div key={type.slug} className="flex items-center gap-3 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-gray-900 shadow-sm">
                <CarTypeIcon type={type.icon} className="h-7 w-7" />
              </div>
              <div>
                <p className="font-medium text-gray-900">{type.label}</p>
                <p className="text-xs text-gray-500">Fixed</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      {message ? <p className="text-sm text-green-700">{message}</p> : null}

      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Rental Locations</h3>
          <p className="text-sm text-gray-500">
            Create the states and cities used in nested rental URLs and in the admin car form.
          </p>
        </div>

        <div className="mt-5 grid gap-6 xl:grid-cols-2">
          <div className="space-y-3 rounded-2xl border border-gray-200 bg-gray-50 p-5">
            <div>
              <h4 className="font-semibold text-gray-900">States</h4>
              <p className="text-sm text-gray-500">Add top-level rental regions like Queensland or New South Wales.</p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Input value={stateName} onChange={(event) => setStateName(event.target.value)} placeholder="State name" />
              <Button variant="outline" disabled={isPending || !stateName.trim()} onClick={() => startTransition(createState)}>
                Add State
              </Button>
            </div>
          </div>

          <div className="space-y-3 rounded-2xl border border-gray-200 bg-gray-50 p-5">
            <div>
              <h4 className="font-semibold text-gray-900">Cities</h4>
              <p className="text-sm text-gray-500">Attach each city to a state so listing URLs stay properly nested.</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
              <Select value={selectedStateId} onValueChange={setSelectedStateId}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select state" />
                </SelectTrigger>
                <SelectContent>
                  {locationStates.map((state) => (
                    <SelectItem key={state.id} value={state.id}>
                      {state.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input value={cityName} onChange={(event) => setCityName(event.target.value)} placeholder="City name" />
              <Button
                variant="outline"
                disabled={isPending || !selectedStateId || !cityName.trim()}
                onClick={() => startTransition(createCity)}
              >
                Add City
              </Button>
            </div>
          </div>
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          {locationStates.map((state) => (
            <div key={state.id} className="rounded-2xl border border-gray-200 bg-white p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h4 className="text-lg font-semibold text-gray-900">{state.name}</h4>
                  <p className="text-xs uppercase tracking-[0.18em] text-gray-500">{state.slug}</p>
                </div>
                <button
                  type="button"
                  className="font-medium text-red-600 hover:text-red-700"
                  onClick={() => startTransition(() => removeState(state.id))}
                >
                  Delete
                </button>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {state.cities.map((city) => (
                  <div key={city.id} className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-gray-50 px-3 py-2 text-sm">
                    <div className="flex flex-col leading-tight">
                      <span>{city.name}</span>
                      <span className="text-[11px] uppercase tracking-[0.14em] text-gray-500">{city.slug}</span>
                    </div>
                    <button
                      type="button"
                      className="font-medium text-red-600 hover:text-red-700"
                      onClick={() => startTransition(() => removeCity(city.id))}
                    >
                      Delete
                    </button>
                  </div>
                ))}

                {state.cities.length === 0 ? (
                  <p className="text-sm text-gray-500">No cities yet in this state.</p>
                ) : null}
              </div>
            </div>
          ))}

          {locationStates.length === 0 ? (
            <p className="text-sm text-amber-700">No rental locations yet. Add a state, then add cities inside it before creating cars.</p>
          ) : null}
        </div>
      </section>

      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Car Brands</h3>
          <p className="text-sm text-gray-500">
            Add and delete the brand filter options used in the frontend sidebar and the admin car form.
          </p>
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <Input
            value={brandName}
            onChange={(event) => setBrandName(event.target.value)}
            placeholder="Brand name"
          />
          <Button
            variant="outline"
            disabled={isPending || !brandName.trim()}
            onClick={() => startTransition(createOption)}
          >
            Add Brand
          </Button>
        </div>

        <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto]">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              <Button type="button" variant="outline" onClick={() => setIsMediaDialogOpen(true)}>
                Choose Logo From Media Library
              </Button>
              {brandLogo ? (
                <button
                  type="button"
                  className="text-sm font-medium text-red-600"
                  onClick={() => setBrandLogo(null)}
                >
                  Remove Selection
                </button>
              ) : null}
            </div>
            <p className="text-xs text-gray-500">
              Optional logo. Upload it once in the shared library, then reuse it here. If omitted, the homepage brand box falls back to text.
            </p>
          </div>

          {brandLogo ? (
            <div className="flex items-center gap-3 rounded-xl border border-dashed border-gray-300 px-4 py-3 text-sm text-gray-600">
              <div className="relative h-10 w-10 overflow-hidden rounded-lg bg-white">
                <Image
                  src={brandLogo.url}
                  alt={brandLogo.altText || `${brandName || "Brand"} logo`}
                  fill
                  className="object-contain"
                  sizes="40px"
                />
              </div>
              <span>Selected logo: {brandLogo.fileName}</span>
            </div>
          ) : null}
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          {brandCategory.options.map((option) => (
            <div
              key={option.id}
              className="inline-flex items-center gap-3 rounded-full border border-gray-200 bg-gray-50 px-3 py-2 text-sm"
            >
              <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-gray-200 bg-white">
                {option.logoUrl ? (
                  <div className="relative h-6 w-6">
                    <Image
                      src={option.logoImage?.url ?? option.logoUrl ?? ""}
                      alt={`${option.name} logo`}
                      fill
                      className="object-contain"
                      sizes="36px"
                    />
                  </div>
                ) : (
                  <span className="text-sm font-semibold text-gray-700">{option.name.charAt(0)}</span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <span>{option.name}</span>
                {!option.logoUrl ? (
                  <span className="rounded-full bg-gray-200 px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide text-gray-600">
                    Text fallback
                  </span>
                ) : null}
              </div>
              <button
                type="button"
                className="font-medium text-red-600 hover:text-red-700"
                onClick={() => startTransition(() => removeOption(option.id))}
              >
                Delete
              </button>
            </div>
          ))}

          {brandCategory.options.length === 0 ? (
            <p className="text-sm text-amber-700">No brands yet. Add brands like Audi, Toyota, Hyundai, or Mercedes here.</p>
          ) : null}
        </div>
      </section>

      <MediaLibraryDialog
        open={isMediaDialogOpen}
        onOpenChange={setIsMediaDialogOpen}
        mode="single"
        title="Choose Brand Logo"
        description="Upload a new logo into the shared media library or reuse an existing one."
        selectedImages={brandLogo ? [brandLogo] : []}
        confirmLabel="Use Selected Logo"
        onConfirmSelection={(images) => setBrandLogo(images[0] ?? null)}
      />
    </div>
  )
}
