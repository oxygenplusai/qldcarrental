"use client"

import { useEffect, useEffectEvent, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import {
  Carousel,
  CarouselApi,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel"
import type { FilterOptionData } from "@/lib/types"
import { cn } from "@/lib/utils"

interface BrandCarouselProps {
  brands: FilterOptionData[]
}

export function BrandCarousel({ brands }: BrandCarouselProps) {
  const [api, setApi] = useState<CarouselApi>()
  const [isPaused, setIsPaused] = useState(false)

  const advanceSlide = useEffectEvent(() => {
    if (!api || isPaused || brands.length < 2) {
      return
    }

    api.scrollNext()
  })

  useEffect(() => {
    if (!api || brands.length < 2) {
      return
    }

    const autoplayId = window.setInterval(() => {
      advanceSlide()
    }, 3200)

    return () => {
      window.clearInterval(autoplayId)
    }
  }, [api, brands.length, advanceSlide])

  return (
    <div
      className="relative mx-auto max-w-6xl px-2 sm:px-16 lg:px-20"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="pointer-events-none absolute inset-y-0 left-2 z-10 w-8 bg-gradient-to-r from-car-yellow via-car-yellow/82 to-transparent sm:left-0 sm:w-14 lg:w-16" />
      <div className="pointer-events-none absolute inset-y-0 right-2 z-10 w-8 bg-gradient-to-l from-car-yellow via-car-yellow/82 to-transparent sm:right-0 sm:w-14 lg:w-16" />

      <Carousel
        setApi={setApi}
        opts={{
          align: "start",
          loop: brands.length > 6,
          dragFree: true,
        }}
        className="w-full"
      >
        <CarouselContent className="py-2">
          {brands.map((brand) => (
            <CarouselItem
              key={brand.id}
              className="basis-[146px] sm:basis-[162px] lg:basis-[176px]"
            >
              <Link
                href={`/car-rentals?brand=${brand.slug}`}
                className="group block"
                title={brand.name}
              >
                <div className="flex h-24 items-center justify-center rounded-[1.7rem] border border-white/16 bg-white/8 p-3 shadow-[0_18px_45px_-30px_rgba(0,0,0,0.55)] transition-all duration-300 hover:-translate-y-0.5 hover:border-white/35 hover:bg-white/14 hover:shadow-[0_20px_48px_-24px_rgba(0,0,0,0.5)] sm:h-28 sm:p-4">
                  {brand.logoUrl ? (
                    <div className="flex h-full w-full items-center justify-center p-1">
                      <div className="relative h-full w-full">
                        <Image
                          src={brand.logoUrl}
                          alt={`${brand.name} logo`}
                          fill
                          className="object-contain"
                          sizes="(max-width: 640px) 120px, (max-width: 1024px) 140px, 160px"
                          loading="lazy"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center text-center">
                      <span className="text-2xl font-black text-white transition-colors group-hover:text-white sm:text-[2rem]">
                        {brand.name.charAt(0)}
                      </span>
                      <span className="max-w-[8rem] text-center text-[10px] uppercase tracking-[0.22em] text-white/76 transition-colors group-hover:text-white sm:text-xs">
                        {brand.name}
                      </span>
                    </div>
                  )}
                </div>
              </Link>
            </CarouselItem>
          ))}
        </CarouselContent>

        <CarouselPrevious
          className={cn(
            "hidden sm:inline-flex -left-10 top-1/2 z-20 size-10 -translate-y-1/2 rounded-full border-white/20 bg-white/12 text-white shadow-lg backdrop-blur-md hover:bg-white hover:text-car-red disabled:opacity-0 lg:-left-12"
          )}
        />
        <CarouselNext
          className={cn(
            "hidden sm:inline-flex -right-10 top-1/2 z-20 size-10 -translate-y-1/2 rounded-full border-white/20 bg-white/12 text-white shadow-lg backdrop-blur-md hover:bg-white hover:text-car-red disabled:opacity-0 lg:-right-12"
          )}
        />
      </Carousel>
    </div>
  )
}
