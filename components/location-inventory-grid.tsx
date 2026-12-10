"use client"

import { useState } from "react"
import Link from "next/link"
import { CarCard } from "@/components/car-card"
import { Button } from "@/components/ui/button"
import type { CarCardData } from "@/lib/types"

interface LocationInventoryGridProps {
  cars: CarCardData[]
  locationName: string
}

const INITIAL_VISIBLE_CARS = 8

export function LocationInventoryGrid({ cars, locationName }: LocationInventoryGridProps) {
  const [visibleCars, setVisibleCars] = useState(INITIAL_VISIBLE_CARS)
  const visibleInventory = cars.slice(0, visibleCars)
  const hasMoreCars = visibleCars < cars.length

  if (cars.length === 0) {
    return (
      <div className="rounded-[2rem] border border-dashed border-gray-300 bg-white p-6 text-center shadow-sm sm:p-10">
        <p className="text-lg font-black text-gray-950">No cars are assigned to {locationName} yet.</p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <Button asChild className="h-12 rounded-xl bg-car-red px-7 font-bold text-white hover:bg-car-red/90">
            <Link href="/car-rentals">Browse full fleet</Link>
          </Button>
          <Button
            asChild
            variant="outline"
            className="h-12 rounded-xl px-7 font-bold hover:border-car-red hover:bg-car-red hover:text-white"
          >
            <a href="tel:+611800753227">Call for availability</a>
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 sm:gap-6">
        {visibleInventory.map((car) => (
          <CarCard key={car.id} car={car} />
        ))}
      </div>

      <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
        {hasMoreCars ? (
          <Button
            type="button"
            className="h-12 rounded-xl bg-car-red px-8 font-bold text-white hover:bg-car-red/90"
            onClick={() => setVisibleCars(cars.length)}
          >
            Show remaining cars
          </Button>
        ) : null}
      </div>
    </div>
  )
}
