'use client'

import { Fragment } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { HeroPicture } from "@/components/hero-picture"
import {
  DEFAULT_HERO_IMAGE,
  DEFAULT_HOMEPAGE_HERO_HEADING,
  DEFAULT_HOMEPAGE_HERO_SUBHEADING,
} from "@/lib/site-defaults"

interface HeroSectionProps {
  heroImage?: string | null
  heroHeading?: string | null
  heroSubheading?: string | null
}

export function HeroSection({ heroImage, heroHeading, heroSubheading }: HeroSectionProps) {
  const resolvedHeroImage = heroImage || DEFAULT_HERO_IMAGE
  const resolvedHeroHeading = heroHeading?.trim() || DEFAULT_HOMEPAGE_HERO_HEADING
  const resolvedHeroSubheading = heroSubheading?.trim() || DEFAULT_HOMEPAGE_HERO_SUBHEADING
  const headingLines = resolvedHeroHeading
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)

  return (
    <section className="bg-white">
      <div className="relative min-h-[56vh] w-full overflow-hidden md:min-h-[66vh] lg:min-h-[90vh]">
        <HeroPicture
          image={resolvedHeroImage}
          alt="Hire car parked on the Gold Coast Esplanade for Queensland car rental"
        />
        <div className="absolute inset-0 bg-linear-to-r from-car-darker/45 via-car-darker/20 to-car-darker/35" />
        <div className="absolute inset-x-0 top-0 h-40 bg-linear-to-b from-car-darker/30 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-linear-to-t from-car-darker/35 to-transparent" />

        <div className="relative z-10 flex min-h-[56vh] flex-col items-center justify-center px-4 py-10 text-center md:min-h-[66vh] lg:min-h-[90vh]">
          <div className="max-w-4xl">
            <h1 className="text-4xl font-black uppercase leading-[0.95] tracking-tight text-white drop-shadow-[0_4px_14px_rgba(0,0,0,0.75)] sm:text-5xl lg:text-6xl animate-fade-in-up opacity-0">
              {headingLines.map((line, index) => (
                <Fragment key={`${line}-${index}`}>
                  {index === 0 ? line : <span className="block">{line}</span>}
                </Fragment>
              ))}
            </h1>
            <h2 className="mt-6 text-lg text-white/95 drop-shadow-[0_2px_10px_rgba(0,0,0,0.7)] sm:text-2xl animate-fade-in-up opacity-0 stagger-1">
              {resolvedHeroSubheading}
            </h2>

            <div className="mt-8 flex justify-center">
              <Button
                asChild
                className="h-11 rounded-xl bg-car-red px-8 text-sm font-semibold text-white hover:bg-white hover:text-car-red animate-fade-in-up opacity-0 stagger-2"
              >
                <Link href="/car-rentals">View Our Fleet</Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

