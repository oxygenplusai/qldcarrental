import Image from "next/image"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { buildCarImageAltText } from "@/lib/seo/car-image-alt"
import { buildCarWhatsAppHref } from "@/lib/whatsapp"
import { WhatsAppIcon } from "@/components/whatsapp-icon"
import type { CarCardData } from "@/lib/types"

interface CarCardProps {
  car: CarCardData
  className?: string
  priority?: boolean
}

const currencyFormatter = new Intl.NumberFormat("en-AU")

export function CarCard({ car, className = "", priority = false }: CarCardProps) {
  const carHref = car.detailHref
  const reserveHref = `/reserve/${car.slug}`
  const whatsappHref = buildCarWhatsAppHref({
    carName: car.name,
    detailHref: carHref,
  })
  const imageAlt = buildCarImageAltText({
    brand: car.brand,
    name: car.name,
    cityName: car.cityName,
  })

  return (
    <div className={`card-premium group flex h-full flex-col overflow-hidden ${className}`}>
      <Link href={carHref} className="relative block aspect-[4/3] overflow-hidden bg-gray-100">
        <Image
          src={car.image}
          alt={imageAlt}
          fill
          className="object-cover transition-transform duration-500 group-hover:scale-105"
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          loading={priority ? "eager" : "lazy"}
          priority={priority}
        />
      </Link>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <Link href={carHref}>
          <h3 className="mb-4 line-clamp-1 text-lg font-bold text-gray-950 transition-colors hover:text-car-yellow">
            {car.name}
          </h3>
        </Link>

        <div className="mb-5 grid grid-cols-2 gap-3">
          <div className="min-w-0">
            <p className="mb-1 text-[11px] font-medium uppercase tracking-wide text-gray-400">Daily</p>
            <p className="whitespace-nowrap text-base font-bold text-car-yellow sm:text-lg lg:text-base xl:text-lg">
              AUD {car.prices.daily.new}
              <span className="ml-1 text-sm font-normal text-gray-500">/ day</span>
            </p>
          </div>
          <div className="min-w-0">
            <p className="mb-1 text-[11px] font-medium uppercase tracking-wide text-gray-400">Monthly</p>
            <p className="whitespace-nowrap text-base font-bold text-car-yellow sm:text-lg lg:text-base xl:text-lg">
              AUD {currencyFormatter.format(car.prices.monthly.new)}
              <span className="ml-1 text-sm font-normal text-gray-500">/ mo.</span>
            </p>
          </div>
        </div>

        <div className="mt-auto flex gap-2">
          <Button
            className="h-11 flex-1 rounded-lg bg-car-yellow text-sm font-semibold text-white hover:bg-car-red"
            asChild
          >
            <Link href={reserveHref} aria-label={`Reserve ${car.name}`}>
              Book Now
            </Link>
          </Button>
          <Button
            variant="outline"
            className="h-11 flex-1 rounded-lg border-[#25D366] bg-[#25D366] text-sm font-semibold text-white hover:bg-[#1ebe5d] hover:text-white"
            asChild
          >
            <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
              <WhatsAppIcon className="mr-2 size-6" />
              Chat
            </a>
          </Button>
        </div>
      </div>
    </div>
  )
}
