'use client'

import { Clock, MapPin, ShieldCheck, Sparkles } from "lucide-react"
import { HomepageCtaButton } from "@/components/homepage-cta-button"
import { useScrollAnimation } from "@/hooks/use-scroll-animation"

interface PromoBannerProps {
  variant?: "yellow" | "dark"
}

const highlights = [
  {
    icon: Clock,
    title: "Fast 10-Minute Handover",
    description: "Skip terminal counters and get straight onto the coast with pre-arranged local pickup.",
  },
  {
    icon: ShieldCheck,
    title: "Transparent Local Pricing",
    description: "No hidden airport surcharges or surprise desk add-ons — clear rates from day one.",
  },
  {
    icon: MapPin,
    title: "Gold Coast & Brisbane Delivery",
    description: "Convenient Arundel depot collection or flexible hotel and local address delivery.",
  },
]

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
            <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-black mb-4 text-white">
              EXPERIENCE
              <br />
              HASSLE-FREE
              <br />
              GOLD COAST CAR RENTAL
            </h2>
            <p
              className={`mb-6 text-sm sm:text-base max-w-lg ${
                variant === "yellow" ? "text-white/80" : "text-gray-300"
              }`}
            >
              No long airport queues. No hidden insurance fees. Just honest service and a curated fleet ready for your Gold Coast adventure. From Surfers Paradise to the Hinterland, we make driving easy.
            </p>
            <HomepageCtaButton href="/car-rentals" className="hover:bg-white/90 hover:text-car-yellow">
              View Our Fleet
            </HomepageCtaButton>
          </div>
          <div className="relative">
            <div className="rounded-2xl border border-white/15 bg-car-darker/35 p-6 shadow-2xl shadow-car-darker/25 backdrop-blur-sm sm:p-8">
              <div className="space-y-5">
                {highlights.map((item) => {
                  const Icon = item.icon
                  return (
                    <div
                      key={item.title}
                      className="flex items-start gap-4 rounded-xl border border-white/10 bg-white/5 p-4"
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/12 text-sky-200">
                        <Icon className="h-5 w-5" />
                      </span>
                      <div>
                        <h3 className="text-sm font-bold text-white sm:text-base">{item.title}</h3>
                        <p className="mt-1 text-xs leading-relaxed text-white/75 sm:text-sm">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
