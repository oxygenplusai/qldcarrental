"use client"

import { useState } from "react"
import Image from "next/image"
import { Flame } from "lucide-react"
import { buildCarImageAltText } from "@/lib/seo/car-image-alt"

interface CarImageGalleryProps {
  brand: string
  carName: string
  cityName: string
  featured: boolean
  images: Array<{
    id: string
    url: string
  }>
  fallbackImage: string
}

export function CarImageGallery({
  brand,
  carName,
  cityName,
  featured,
  images,
  fallbackImage,
}: CarImageGalleryProps) {
  const galleryImages =
    images.length > 0
      ? images
      : [
          {
            id: `${carName}-fallback`,
            url: fallbackImage,
          },
        ]
  const [activeImageIndex, setActiveImageIndex] = useState(0)
  const activeImage = galleryImages[activeImageIndex] ?? galleryImages[0]
  const mainImageAlt = buildCarImageAltText({
    brand,
    name: carName,
    cityName,
  })

  return (
    <div>
      <div className="group relative mb-3 aspect-[4/3] overflow-hidden rounded-2xl bg-white shadow-sm sm:mb-4">
        <Image
          src={activeImage.url}
          alt={mainImageAlt}
          fill
          className="object-cover transition-transform duration-500 group-hover:scale-105"
          sizes="(max-width: 1024px) 100vw, 50vw"
          priority
        />
        {featured ? (
          <div className="absolute left-4 top-4 flex items-center gap-1.5 rounded-full bg-car-red px-3 py-1.5 text-sm font-medium text-white shadow-lg">
            <Flame className="h-4 w-4" />
            Featured
          </div>
        ) : null}
      </div>

      <div className="grid grid-cols-4 gap-2 sm:gap-3">
        {galleryImages.slice(0, 4).map((image, index) => {
          const isActive = activeImage.id === image.id

          return (
            <button
              key={image.id}
              type="button"
              onClick={() => setActiveImageIndex(index)}
              className={`relative aspect-[4/3] overflow-hidden rounded-xl bg-white transition-all ${
                isActive
                  ? "ring-2 ring-car-yellow"
                  : "cursor-pointer hover:opacity-80"
              }`}
              aria-label={`Show ${carName} image ${index + 1}`}
            >
              <Image
                src={image.url}
                alt={buildCarImageAltText({
                  brand,
                  name: carName,
                  cityName,
                  viewIndex: index + 1,
                })}
                fill
                className="object-cover"
                sizes="(max-width: 1024px) 25vw, 12.5vw"
                loading="lazy"
              />
            </button>
          )
        })}
      </div>
    </div>
  )
}
