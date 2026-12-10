'use client'

import type { FilterOptionData } from "@/lib/types"
import { BrandCarousel } from "@/components/brand-carousel"
import { HomepageCtaButton } from "@/components/homepage-cta-button"

interface BrandStripProps {
  brands: FilterOptionData[]
}

export function BrandStrip({ brands }: BrandStripProps) {
  return (
    <section className="relative overflow-hidden bg-car-yellow py-10 sm:py-14 lg:py-16">
      {/* Subtle top edge */}
      <div className="absolute inset-x-0 top-0 h-px bg-white/25" />
      
      <div className="container mx-auto px-4">
        <div className="text-center mb-8 sm:mb-10">
          <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-black text-white uppercase tracking-wide animate-fade-in-up opacity-0">
            Iconic Brands. <span className="text-white">Exceptional Performance.</span>
          </h2>
          <p className="mx-auto mt-3 max-w-3xl px-4 text-sm leading-6 text-white/75 sm:px-8 sm:text-base sm:leading-7 animate-fade-in-up opacity-0 stagger-1">
            From the precision of European luxury to the reliability of Japanese engineering, drive the world&apos;s most prestigious names on the Gold Coast.
          </p>
        </div>
        
        <div className="animate-fade-in-up opacity-0 stagger-2">
          <BrandCarousel brands={brands} />
        </div>

        <div className="flex justify-center mt-8">
          <HomepageCtaButton href="/car-rentals" className="hover:bg-white/90 hover:text-car-yellow animate-fade-in-up opacity-0 stagger-3">
            View All Brands
          </HomepageCtaButton>
        </div>
      </div>

      {/* Subtle bottom edge */}
      <div className="absolute inset-x-0 bottom-0 h-px bg-white/20" />
    </section>
  )
}

