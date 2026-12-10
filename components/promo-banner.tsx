'use client'

import Image from "next/image"
import { Sparkles } from "lucide-react"
import { HomepageCtaButton } from "@/components/homepage-cta-button"
import { useScrollAnimation } from "@/hooks/use-scroll-animation"

interface PromoBannerProps {
  variant?: "yellow" | "dark"
}

export function PromoBanner({ variant = "dark" }: PromoBannerProps) {
  const ref = useScrollAnimation<HTMLElement>()
  
  return (
    <section
      ref={ref}
      className={`relative overflow-hidden py-12 sm:py-16 lg:py-20 opacity-0 ${
        variant === "yellow"
          ? "bg-gradient-to-br from-car-yellow via-car-yellow to-car-red text-white"
          : "bg-car-dark"
      }`}
    >
      <div className="container relative z-10 mx-auto px-4">
        <div className="grid items-center gap-8 md:grid-cols-2 lg:gap-12">
          <div className="relative z-10">
            <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium mb-4 ${
              variant === "yellow" ? "bg-white/15 text-white" : "bg-white/10 text-white"
            }`}>
              <Sparkles className="h-4 w-4" />
              The Local Advantage
            </div>
            <h2
              className={`text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-black mb-4 ${
                variant === "yellow" ? "text-white" : "text-white"
              }`}
            >
              EXPERIENCE
              <br />
              HASSLE-FREE
              <br />
              GOLD COAST CAR HIRE
            </h2>
            <p
              className={`mb-6 text-sm sm:text-base max-w-lg ${
                variant === "yellow" ? "text-white/80" : "text-gray-300"
              }`}
            >
              No long airport queues. No hidden insurance fees. Just honest service and a premium fleet ready for your Gold Coast adventure. From Surfers Paradise to the Hinterland, we make driving easy.
            </p>
            <HomepageCtaButton href="/car-rentals" className="hover:bg-white/90 hover:text-car-yellow">
              View Our Fleet
            </HomepageCtaButton>
          </div>
          <div className="relative">
            <div className="relative h-56 overflow-hidden rounded-xl border border-white/15 bg-car-darker/20 shadow-2xl shadow-car-darker/25 sm:h-72 md:h-80">
              <Image
                src="/experience.webp"
                alt="Premium rental car"
                fill
                className="object-cover"
                sizes="(max-width: 768px) 100vw, 50vw"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-car-darker/28 via-transparent to-white/5" />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}


