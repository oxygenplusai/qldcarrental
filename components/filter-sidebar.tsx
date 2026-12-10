"use client"

import { useEffect, useState } from "react"
import { RotateCcw, X } from "lucide-react"
import { CarTypeIcon } from "@/components/car-type-icon"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Slider } from "@/components/ui/slider"
import type { FilterOptionData, FixedCarTypeData, PriceBounds } from "@/lib/types"

interface FilterSidebarProps {
  brandOptions: FilterOptionData[]
  carTypes: FixedCarTypeData[]
  selectedBrandSlugs: string[]
  selectedCarTypeSlug: string | null
  priceBounds: PriceBounds
  selectedMinPrice: number
  selectedMaxPrice: number
  isOpen?: boolean
  onClose?: () => void
  onToggleBrand: (brandSlug: string) => void
  onSelectCarType: (carTypeSlug: string | null) => void
  onSelectPriceRange: (range: [number, number]) => void
  onReset: () => void
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max)
}

export function FilterSidebar({
  brandOptions,
  carTypes,
  selectedBrandSlugs,
  selectedCarTypeSlug,
  priceBounds,
  selectedMinPrice,
  selectedMaxPrice,
  isOpen,
  onClose,
  onToggleBrand,
  onSelectCarType,
  onSelectPriceRange,
  onReset,
}: FilterSidebarProps) {
  const [minInput, setMinInput] = useState(String(selectedMinPrice))
  const [maxInput, setMaxInput] = useState(String(selectedMaxPrice))

  useEffect(() => {
    setMinInput(String(selectedMinPrice))
  }, [selectedMinPrice])

  useEffect(() => {
    setMaxInput(String(selectedMaxPrice))
  }, [selectedMaxPrice])

  const updateMinPrice = (nextValue: number) => {
    const min = clamp(nextValue, priceBounds.min, selectedMaxPrice)
    onSelectPriceRange([min, selectedMaxPrice])
  }

  const updateMaxPrice = (nextValue: number) => {
    const max = clamp(nextValue, selectedMinPrice, priceBounds.max)
    onSelectPriceRange([selectedMinPrice, max])
  }

  const handlePriceInputChange = (
    rawValue: string,
    setValue: (value: string) => void,
    applyValue: (value: number) => void
  ) => {
    const sanitizedValue = rawValue.replace(/[^\d]/g, "")
    setValue(sanitizedValue)

    if (!sanitizedValue) {
      return
    }

    applyValue(Number(sanitizedValue))
  }

  return (
    <>
      {isOpen ? (
        <div className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden" onClick={onClose} />
      ) : null}

      <aside
        className={`
          fixed left-0 top-0 z-50 h-full w-[85%] max-w-sm -translate-x-full overflow-y-auto rounded-r-2xl bg-white shadow-2xl
          transition-transform duration-300 lg:static lg:z-0 lg:h-auto lg:w-72 lg:max-w-none lg:translate-x-0 lg:rounded-xl lg:shadow-none lg:self-start
          ${isOpen ? "translate-x-0" : "lg:translate-x-0"}
        `}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-white p-4 lg:hidden">
          <h2 className="text-lg font-bold">Filters</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close filters"
            className="rounded-lg p-2 transition-colors hover:bg-gray-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 p-4 lg:p-5">
          <div className="hidden items-center justify-between lg:flex">
            <h2 className="text-lg font-bold text-gray-900">Filters</h2>
            <button
              type="button"
              onClick={onReset}
              className="flex items-center gap-1 text-sm text-gray-500 transition-colors hover:text-car-dark"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          </div>

          <div className="rounded-xl border border-gray-100 bg-white p-4">
            <h3 className="text-sm font-semibold text-gray-900">Price, AUD</h3>
            <div className="mt-4">
              <Slider
                min={priceBounds.min}
                max={priceBounds.max}
                step={50}
                value={[selectedMinPrice, selectedMaxPrice]}
                onValueChange={(value) => {
                  if (value.length === 2) {
                    onSelectPriceRange([value[0], value[1]])
                  }
                }}
                className="[&_[data-slot=slider-range]]:bg-car-red [&_[data-slot=slider-thumb]]:border-car-red"
              />
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-gray-200 bg-white p-3">
                <p className="text-[11px] font-medium uppercase tracking-wide text-gray-400">Min</p>
                <div className="mt-2 flex items-center gap-2">
                  <span className="text-xs font-semibold text-gray-500">AUD</span>
                  <Input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={minInput}
                    placeholder="0"
                    onChange={(event) =>
                      handlePriceInputChange(event.target.value, setMinInput, updateMinPrice)
                    }
                    onBlur={() => {
                      if (!minInput) {
                        setMinInput(String(selectedMinPrice))
                      }
                    }}
                    className="border-0 p-0 shadow-none focus-visible:ring-0"
                  />
                </div>
              </div>

              <div className="rounded-lg border border-gray-200 bg-white p-3">
                <p className="text-[11px] font-medium uppercase tracking-wide text-gray-400">Max</p>
                <div className="mt-2 flex items-center gap-2">
                  <span className="text-xs font-semibold text-gray-500">AUD</span>
                  <Input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={maxInput}
                    placeholder="2000"
                    onChange={(event) =>
                      handlePriceInputChange(event.target.value, setMaxInput, updateMaxPrice)
                    }
                    onBlur={() => {
                      if (!maxInput) {
                        setMaxInput(String(selectedMaxPrice))
                      }
                    }}
                    className="border-0 p-0 shadow-none focus-visible:ring-0"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-gray-100 bg-white p-4">
            <h3 className="text-sm font-semibold text-gray-900">Preferred Car Brand</h3>
            <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
              {brandOptions.map((brand) => (
                <label key={brand.id} className="flex items-center gap-2.5 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    checked={selectedBrandSlugs.includes(brand.slug)}
                    onChange={() => onToggleBrand(brand.slug)}
                    className="h-4 w-4 rounded border-gray-300 text-car-red focus:ring-car-red"
                  />
                  <span>{brand.name}</span>
                </label>
              ))}
            </div>

            {brandOptions.length === 0 ? (
              <p className="mt-4 text-sm text-gray-500">No brands are available yet.</p>
            ) : null}
          </div>

          <div className="rounded-xl border border-gray-100 bg-white p-4">
            <h3 className="text-sm font-semibold text-gray-900">Select Type Of Car</h3>
            <div className="mt-4 space-y-3">
              {carTypes.map((type) => {
                const isSelected = selectedCarTypeSlug === type.slug

                return (
                  <button
                    key={type.slug}
                    type="button"
                    onClick={() => onSelectCarType(isSelected ? null : type.slug)}
                    className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left transition-colors ${
                      isSelected
                        ? "border-car-red bg-car-red/5 text-car-red"
                        : "border-gray-200 bg-white text-gray-800 hover:border-gray-300"
                    }`}
                  >
                    <div
                      className={`flex h-9 w-9 items-center justify-center rounded-full ${
                        isSelected ? "bg-car-red/10" : "bg-gray-100"
                      }`}
                    >
                      <CarTypeIcon type={type.icon} className="h-6 w-6" />
                    </div>
                    <span className="font-medium">{type.label}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="sticky bottom-0 bg-white pb-2 pt-4 lg:hidden">
            <Button className="h-12 w-full rounded-xl bg-car-yellow text-white hover:bg-car-red" onClick={onClose}>
              Done
            </Button>
            <button
              type="button"
              onClick={onReset}
              className="mt-2 w-full text-sm text-gray-500 transition-colors hover:text-car-dark"
            >
              Reset All Filters
            </button>
          </div>
        </div>
      </aside>
    </>
  )
}
