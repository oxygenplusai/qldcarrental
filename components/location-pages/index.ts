import { createElement, type ReactNode } from "react"
import { BurleighHeadsPage } from "@/components/location-pages/burleigh-heads"
import type { LocationPageConfig } from "@/lib/locations"
import { BroadbeachPage } from "@/components/location-pages/broadbeach"
import { CoolangattaPage } from "@/components/location-pages/coolangatta"
import { DefaultLocationPage } from "@/components/location-pages/default"
import { GoldCoastAirportPage } from "@/components/location-pages/gold-coast-airport"
import { GoldCoastPage } from "@/components/location-pages/gold-coast"
import { SouthportPage } from "@/components/location-pages/southport"
import { SurfersParadisePage } from "@/components/location-pages/surfers-paradise"

type LocationPageProps = {
  location: LocationPageConfig
}

type LocationPageComponent = (props: LocationPageProps) => ReactNode | Promise<ReactNode>

const dedicatedLocationPages: Record<string, LocationPageComponent> = {
  "car-hire-gold-coast": GoldCoastPage,
  "car-hire-gold-coast-airport": GoldCoastAirportPage,
  "car-hire-broadbeach": BroadbeachPage,
  "car-hire-burleigh-heads": BurleighHeadsPage,
  "car-hire-coolangatta": CoolangattaPage,
  "car-hire-southport": SouthportPage,
  "car-hire-surfers-paradise": SurfersParadisePage,
}

export function getLocationPageComponent(slug: string) {
  return dedicatedLocationPages[slug] ?? DefaultLocationPage
}

export function renderLocationPage(slug: string, location: LocationPageConfig) {
  switch (slug) {
    case "car-hire-gold-coast":
      return createElement(GoldCoastPage, { location })
    case "car-hire-gold-coast-airport":
      return createElement(GoldCoastAirportPage, { location })
    case "car-hire-broadbeach":
      return createElement(BroadbeachPage, { location })
    case "car-hire-burleigh-heads":
      return createElement(BurleighHeadsPage, { location })
    case "car-hire-coolangatta":
      return createElement(CoolangattaPage, { location })
    case "car-hire-southport":
      return createElement(SouthportPage, { location })
    case "car-hire-surfers-paradise":
      return createElement(SurfersParadisePage, { location })
    default:
      return createElement(DefaultLocationPage, { location })
  }
}
