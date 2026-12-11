import { DEFAULT_HERO_IMAGE } from "@/lib/site-defaults"
import { slugify } from "@/lib/slug"

export type LocationPageType = "city" | "airport" | "suburb"

export interface LocationFaq {
  question: string
  answer: string
}

export interface LocationAddress {
  streetAddress: string
  addressLocality: string
  addressRegion: string
  postalCode: string
  addressCountry: "AU"
}

export interface LocationInventoryItem {
  title: string
  typeSlug: string
  priceFrom: number
  tag: string
  description: string
}

export interface LocationDrive {
  title: string
  distance: string
  description: string
  blogHref?: string
}

export interface PickupDetails {
  heading: string
  meetingPoint: string
  delivery: string
  deliveryRadius: string
  hours: string
  afterHours: string
  notes: string[]
}

export interface LocationReview {
  quote: string
  name: string
  context: string
}

export interface LocationPageConfig {
  locationId: string
  slug: string
  type: LocationPageType
  displayName: string
  h1?: string
  seoTitle?: string
  seoDescription?: string
  parentCity?: string
  airportCode?: string
  region: string
  regionSlug: string
  heroImage: string
  inventoryCitySlugs: string[]
  introText: string
  pickupDetails: PickupDetails
  faqs: LocationFaq[]
  nearbyLocationSlugs: string[]
  geo: {
    latitude: number
    longitude: number
  }
  address: LocationAddress
  inventory: LocationInventoryItem[]
  topDrives: LocationDrive[]
  bestCarSection: {
    heading: string
    description: string
    items: Array<{
      title: string
      description: string
    }>
  }
  localTips: string
  reviews: LocationReview[]
}

export interface LocationRegionCard {
  name: string
  slug: string
  description: string
  featuredLocationSlug: string
}

export const LOCATION_PHONE_LABEL = "+61 1800753227"
export const LOCATION_PHONE_HREF = "tel:+611800753227"

const defaultInventory: LocationInventoryItem[] = [
  {
    title: "Economy and hatchback cars",
    typeSlug: "economy-cars",
    priceFrom: 29,
    tag: "city parking",
    description: "Compact cars for quick trips, easy parking, and budget-friendly daily hire.",
  },
  {
    title: "Sedan cars",
    typeSlug: "sedan-cars",
    priceFrom: 35,
    tag: "business travel",
    description: "Comfortable sedans for meetings, hotel stays, and longer highway drives.",
  },
  {
    title: "SUV cars",
    typeSlug: "suv-cars",
    priceFrom: 59,
    tag: "families and luggage",
    description: "Practical SUVs for families, airport bags, beach gear, and regional touring.",
  },
  {
    title: "Luxury cars",
    typeSlug: "luxury-cars",
    priceFrom: 189,
    tag: "premium trips",
    description: "Premium vehicles for special events, executive travel, and standout weekends.",
  },
]

const defaultReviews: LocationReview[] = [
  {
    quote: "The pickup process was simple, the pricing was clear, and the team confirmed everything before arrival.",
    name: "Sarah M.",
    context: "Queensland holiday rental",
  },
  {
    quote: "We avoided the long desk queue and had a vehicle that suited our luggage and travel plans.",
    name: "Daniel R.",
    context: "Airport collection",
  },
  {
    quote: "Helpful communication from start to finish. The car was clean, comfortable, and ready when promised.",
    name: "Priya K.",
    context: "Family SUV hire",
  },
]

function buildIntroText(displayName: string, locationType: LocationPageType, parentCity?: string) {
  const areaLabel = parentCity ? `${displayName} and ${parentCity}` : displayName
  const locationPhrase =
    locationType === "airport"
      ? "airport arrivals, delayed flights, luggage collection, hotel transfers, and onward Queensland travel"
      : locationType === "suburb"
        ? "local stays, hotel delivery, apartment pickups, beach days, business meetings, and flexible suburban travel"
        : "city stays, airport transfers, family holidays, business trips, weekend escapes, and longer Queensland road trips"

  return `Car hire ${displayName} should be simple, transparent, and planned around the way you actually travel. QLD Car Rental supports customers in ${areaLabel} with practical pickup options, clear communication, and a fleet that covers everyday economy cars, comfortable sedans, family SUVs, and premium vehicles. Instead of forcing every customer into the same counter process, our team helps confirm the right pickup point, vehicle type, timing, and delivery option before the booking is finalised. That matters in Queensland, where travel plans often include luggage, hotel check-ins, beach gear, family members, airport timing, and longer drives between coastal and inland destinations.

When you book car hire ${displayName}, the goal is to remove uncertainty before you arrive. We help you understand where collection can happen, what information is needed, whether delivery is practical for your address, and which vehicle category makes sense for your route. Customers use this location for ${locationPhrase}. Pricing is explained before confirmation, so there are no hidden surprises at pickup. If you need a short daily hire, a longer rental, a larger SUV, or a premium vehicle for a specific occasion, the booking team can guide the choice based on your dates and passenger needs.

This location page is designed to help travellers compare pickup options before calling or browsing the fleet. You can review popular vehicle categories, local pickup notes, nearby areas, common questions, and suggested drives from ${displayName}. If your itinerary changes, contact the team early so the pickup plan can be adjusted. QLD Car Rental keeps the process local, responsive, and focused on getting you on the road with the right vehicle for your Queensland trip.`
}

function buildLocalTips(displayName: string, locationType: LocationPageType, parentCity?: string) {
  const areaLabel = parentCity ?? displayName
  const airportAdvice =
    locationType === "airport"
      ? " If you are arriving by air, keep your flight number, landing time, and baggage plans ready when confirming the booking."
      : ""

  return `Before booking car hire ${displayName}, think carefully about your first hour after pickup and your final return plan. Queensland travel can involve busy beach roads, event traffic, toll routes, hotel loading zones, and longer distances than visitors expect. If you are staying around ${areaLabel}, choose a vehicle with enough luggage room rather than selecting only by daily price. A compact car is useful for short city trips and tight parking, while an SUV is usually better for families, surf equipment, prams, golf bags, or multi-stop holidays. Premium and luxury vehicles should be booked earlier because availability can change quickly around weekends, holidays, school breaks, and major events.

For smoother collection, confirm your pickup address, phone number, driver details, and expected arrival time before the booking day.${airportAdvice} Ask about toll roads if your route includes Brisbane, the Gold Coast, airport corridors, or longer highway travel. If you plan to visit beaches, national parks, theme parks, shopping centres, or regional towns from ${displayName}, allow extra travel time and check parking conditions in advance. The safest approach is to call QLD Car Rental with your dates and route so the team can recommend the right vehicle category and pickup arrangement.`
}

function buildFaqs(displayName: string, locationType: LocationPageType): LocationFaq[] {
  const airportLabel = locationType === "airport" ? " at the airport" : ""

  return [
    {
      question: `Can I book car hire ${displayName} online or by phone?`,
      answer: `Yes. You can browse available vehicle categories online, then call QLD Car Rental to confirm car hire ${displayName}${airportLabel}, pricing, pickup timing, and delivery details.`,
    },
    {
      question: `Is delivery available for car hire ${displayName}?`,
      answer:
        "Delivery may be available depending on the address, vehicle, booking time, and team availability. Confirm the delivery address before the booking is finalised.",
    },
    {
      question: `What vehicles are best for ${displayName}?`,
      answer:
        "Economy cars suit short local trips, sedans work well for business travel, SUVs are best for families and luggage, and luxury cars are ideal for premium occasions.",
    },
    {
      question: `Can I collect a vehicle after normal business hours?`,
      answer:
        "After-hours arrangements may be possible for selected bookings. Speak with the team early so the pickup process and any special instructions can be confirmed.",
    },
    {
      question: `Do I need to confirm my pickup point for car hire ${displayName}?`,
      answer:
        "Yes. Always confirm the exact pickup point, contact number, driver name, and arrival time before travelling to collect the vehicle.",
    },
    {
      question: "Are there hidden fees?",
      answer:
        "QLD Car Rental focuses on transparent pricing. Any delivery, toll, return, or special-condition charges should be discussed before the booking is confirmed.",
    },
  ]
}

function createPickupDetails(displayName: string, locationType: LocationPageType): PickupDetails {
  return {
    heading: `Pickup details for ${displayName}`,
    meetingPoint:
      locationType === "airport"
        ? "Airport pickup instructions are confirmed after booking because meeting points can vary by terminal, arrival time, and vehicle availability."
        : "Pickup can usually be planned around practical local meeting points, hotels, apartments, or nearby delivery zones.",
    delivery:
      "Free delivery is available in major city areas when the address, vehicle, and booking time are suitable.",
    deliveryRadius:
      locationType === "airport"
        ? "Airport terminal and nearby hotel delivery is confirmed during booking."
        : "Delivery is generally available within the local city area, subject to vehicle and timing availability.",
    hours: "Monday to Saturday 9:00 AM - 8:00 PM. Sunday 10:00 AM - 8:00 PM.",
    afterHours:
      "After-hours pickup may be available by prior arrangement. Confirm this before booking, especially for late flights or early departures.",
    notes: [
      "Keep your licence and contact number ready before pickup.",
      "Confirm luggage space if you are travelling with family or airport bags.",
      "Ask about toll roads if your route includes Brisbane or airport corridors.",
      "Share your arrival time early so the pickup plan can be confirmed.",
    ],
  }
}

function createTopDrives(displayName: string): LocationDrive[] {
  return [
    {
      title: `${displayName} to the Gold Coast beaches`,
      distance: "Local to 90 min",
      description: "Plan a beach day with enough boot space for bags, towels, and family gear.",
    },
    {
      title: `${displayName} to Brisbane`,
      distance: "30 min to 2.5 hrs",
      description: "A practical highway drive for events, business meetings, airport runs, and city stays.",
    },
    {
      title: `${displayName} to the hinterland`,
      distance: "45 min to 2 hrs",
      description: "Choose an SUV or comfortable sedan for scenic drives, lookouts, markets, and regional stops.",
    },
  ]
}

function createBestCarSection(displayName: string, locationType: LocationPageType) {
  return {
    heading: `Best car for ${displayName}`,
    description:
      locationType === "airport"
        ? `For ${displayName}, choose the vehicle around luggage, arrival timing, passenger comfort, and how far you are driving after pickup. These options cover the most common airport rental needs.`
        : `For ${displayName}, the best car depends on parking, passengers, luggage, and how far you plan to drive after pickup.`,
    items: [
      {
        title: "Economy Cars",
        description: `Best for short ${displayName} trips, solo travellers, quick errands, easy parking, and keeping daily hire costs low.`,
      },
      {
        title: "Hatchback Cars",
        description: `A practical choice around ${displayName} hotels, beaches, shops, and apartments when you want compact handling with useful boot space.`,
      },
      {
        title: "Sedan Cars",
        description: `Comfortable for business travel, couples, airport transfers, and longer highway drives from ${displayName}.`,
      },
      {
        title: "SUV Cars",
        description: `Recommended for families, luggage, prams, beach gear, theme parks, and longer Queensland routes from ${displayName}.`,
      },
      {
        title: "Luxury Cars",
        description: `Ideal for premium weekends, executive travel, weddings, events, and special occasions in ${displayName}.`,
      },
    ],
  }
}

function createLocationPage(input: {
  type: LocationPageType
  displayName: string
  slug: string
  h1?: string
  seoTitle?: string
  seoDescription?: string
  parentCity?: string
  airportCode?: string
  region: string
  regionSlug: string
  heroImage?: string
  inventoryCitySlugs?: string[]
  geo: { latitude: number; longitude: number }
  address: LocationAddress
  nearbyLocationSlugs: string[]
}): LocationPageConfig {
  const ownInventorySlug = input.slug.replace(/^car-hire-/, "")
  const parentInventorySlug = input.parentCity ? slugify(input.parentCity) : null
  const inventoryCitySlugs = Array.from(
    new Set([ownInventorySlug, parentInventorySlug, input.regionSlug, ...(input.inventoryCitySlugs ?? [])].filter(Boolean))
  ) as string[]

  return {
    ...input,
    locationId: input.slug,
    heroImage: input.heroImage ?? DEFAULT_HERO_IMAGE,
    inventoryCitySlugs,
    introText: buildIntroText(input.displayName, input.type, input.parentCity),
    pickupDetails: createPickupDetails(input.displayName, input.type),
    faqs: buildFaqs(input.displayName, input.type),
    inventory: defaultInventory,
    topDrives: createTopDrives(input.displayName),
    bestCarSection: createBestCarSection(input.displayName, input.type),
    localTips: buildLocalTips(input.displayName, input.type, input.parentCity),
    reviews: defaultReviews,
  }
}

const goldCoastAddress: LocationAddress = {
  streetAddress: "5 Wrights Place",
  addressLocality: "Arundel",
  addressRegion: "QLD",
  postalCode: "4214",
  addressCountry: "AU",
}

const brisbaneAddress: LocationAddress = {
  streetAddress: "Brisbane CBD",
  addressLocality: "Brisbane",
  addressRegion: "QLD",
  postalCode: "4000",
  addressCountry: "AU",
}

export const locationPages: LocationPageConfig[] = [
  createLocationPage({
    type: "city",
    displayName: "Gold Coast",
    slug: "car-hire-gold-coast",
    h1: "Car Hire Gold Coast",
    seoTitle: "Car Hire Gold Coast | Local Pickup, No Queues | QLD Car Rental",
    seoDescription:
      "Hire a car on the Gold Coast from $69/day. Local fleet, no airport queues. Pick up from Arundel and explore 57km of coastline. Book online or call +61 1800753227",
    region: "Gold Coast",
    regionSlug: "gold-coast",
    heroImage: DEFAULT_HERO_IMAGE,
    geo: { latitude: -28.0167, longitude: 153.4 },
    address: goldCoastAddress,
    nearbyLocationSlugs: [
      "car-hire-surfers-paradise",
      "car-hire-broadbeach",
      "car-hire-gold-coast-airport",
      "car-hire-brisbane",
      "car-hire-sunshine-coast",
    ],
  }),
  createLocationPage({
    type: "airport",
    displayName: "Gold Coast Airport",
    slug: "car-hire-gold-coast-airport",
    h1: "Car Hire Gold Coast Airport",
    seoTitle: "Car Hire Gold Coast Airport | No Queues | QLD Car Rental",
    seoDescription:
      "Pick up your hire car near Gold Coast Airport (OOL). Skip terminal queues - we deliver or you collect from our Arundel depot 12 mins away. From $69/day.",
    parentCity: "Gold Coast",
    airportCode: "OOL",
    region: "Gold Coast",
    regionSlug: "gold-coast",
    heroImage: DEFAULT_HERO_IMAGE,
    geo: { latitude: -28.1644, longitude: 153.5047 },
    address: {
      streetAddress: "Gold Coast Airport",
      addressLocality: "Bilinga",
      addressRegion: "QLD",
      postalCode: "4225",
      addressCountry: "AU",
    },
    nearbyLocationSlugs: [
      "car-hire-gold-coast",
      "car-hire-surfers-paradise",
      "car-hire-broadbeach",
      "car-hire-burleigh-heads",
      "car-hire-brisbane-airport",
    ],
  }),
  createLocationPage({
    type: "suburb",
    displayName: "Surfers Paradise",
    slug: "car-hire-surfers-paradise",
    h1: "Car Hire Surfers Paradise",
    seoTitle: "Car Hire Surfers Paradise | Beaches & Parks | QLD Car Rental",
    seoDescription:
      "Hire a car in Surfers Paradise and see the Gold Coast on your schedule. Theme parks in 35 min, Byron Bay in 90. No midnight surge pricing. From $69/day.",
    parentCity: "Gold Coast",
    region: "Gold Coast",
    regionSlug: "gold-coast",
    heroImage: DEFAULT_HERO_IMAGE,
    geo: { latitude: -28.0024, longitude: 153.4311 },
    address: {
      streetAddress: "Surfers Paradise",
      addressLocality: "Surfers Paradise",
      addressRegion: "QLD",
      postalCode: "4217",
      addressCountry: "AU",
    },
    nearbyLocationSlugs: [
      "car-hire-gold-coast",
      "car-hire-broadbeach",
      "car-hire-southport",
      "car-hire-burleigh-heads",
      "car-hire-gold-coast-airport",
    ],
  }),
  createLocationPage({
    type: "suburb",
    displayName: "Broadbeach",
    slug: "car-hire-broadbeach",
    h1: "Car Hire Broadbeach",
    seoTitle: "Car Hire Broadbeach | Pacific Fair & The Star | QLD Car Rental",
    seoDescription:
      "Hire a car in Broadbeach from $69/day. Explore Pacific Fair, The Star Casino, and the Gold Coast's best dining strip. Hotel delivery available. Book now.",
    parentCity: "Gold Coast",
    region: "Gold Coast",
    regionSlug: "gold-coast",
    heroImage: DEFAULT_HERO_IMAGE,
    geo: { latitude: -28.0293, longitude: 153.4312 },
    address: {
      streetAddress: "90 Surf Parade",
      addressLocality: "Broadbeach",
      addressRegion: "QLD",
      postalCode: "4218",
      addressCountry: "AU",
    },
    nearbyLocationSlugs: [
      "car-hire-gold-coast",
      "car-hire-surfers-paradise",
      "car-hire-burleigh-heads",
      "car-hire-gold-coast-airport",
      "car-hire-brisbane",
    ],
  }),
  createLocationPage({
    type: "suburb",
    displayName: "Southport",
    slug: "car-hire-southport",
    h1: "Car Hire Southport",
    seoTitle: "Car Hire Southport | CBD & Broadwater | QLD Car Rental",
    seoDescription:
      "Hire a car in Southport, the Gold Coast's CBD. Easy M1 access, Broadwater Parklands, GCUH, and HOTA nearby. Hotel delivery available. From $69/day.",
    parentCity: "Gold Coast",
    region: "Gold Coast",
    regionSlug: "gold-coast",
    heroImage: DEFAULT_HERO_IMAGE,
    geo: { latitude: -27.9679, longitude: 153.4145 },
    address: {
      streetAddress: "Southport",
      addressLocality: "Southport",
      addressRegion: "QLD",
      postalCode: "4215",
      addressCountry: "AU",
    },
    nearbyLocationSlugs: [
      "car-hire-gold-coast",
      "car-hire-surfers-paradise",
      "car-hire-broadbeach",
      "car-hire-brisbane",
      "car-hire-gold-coast-airport",
    ],
  }),
  createLocationPage({
    type: "suburb",
    displayName: "Burleigh Heads",
    slug: "car-hire-burleigh-heads",
    h1: "Car Hire Burleigh Heads",
    seoTitle: "Car Hire Burleigh Heads | James St & Beyond | QLD Car Rental",
    seoDescription:
      "Explore Burleigh Heads and the Gold Coast hinterland by hire car. National park koalas, James Street cafes, and Byron Bay in 80 minutes. From $69/day.",
    parentCity: "Gold Coast",
    region: "Gold Coast",
    regionSlug: "gold-coast",
    heroImage: DEFAULT_HERO_IMAGE,
    geo: { latitude: -28.0886, longitude: 153.45 },
    address: {
      streetAddress: "Burleigh Heads",
      addressLocality: "Burleigh Heads",
      addressRegion: "QLD",
      postalCode: "4220",
      addressCountry: "AU",
    },
    nearbyLocationSlugs: [
      "car-hire-gold-coast",
      "car-hire-broadbeach",
      "car-hire-surfers-paradise",
      "car-hire-gold-coast-airport",
      "car-hire-brisbane",
    ],
  }),
  createLocationPage({
    type: "suburb",
    displayName: "Coolangatta",
    slug: "car-hire-coolangatta",
    h1: "Car Hire Coolangatta",
    seoTitle: "Car Hire Coolangatta | OOL Airport & Byron | QLD Car Rental",
    seoDescription:
      "Hire a car in Coolangatta from $69/day. Minutes from OOL Airport. Explore Kirra, Rainbow Bay, and drive to Byron Bay in 70 minutes. Book now.",
    parentCity: "Gold Coast",
    region: "Gold Coast",
    regionSlug: "gold-coast",
    heroImage: DEFAULT_HERO_IMAGE,
    geo: { latitude: -28.1694, longitude: 153.5353 },
    address: {
      streetAddress: "Coolangatta",
      addressLocality: "Coolangatta",
      addressRegion: "QLD",
      postalCode: "4225",
      addressCountry: "AU",
    },
    nearbyLocationSlugs: [
      "car-hire-gold-coast-airport",
      "car-hire-gold-coast",
      "car-hire-surfers-paradise",
      "car-hire-broadbeach",
      "car-hire-burleigh-heads",
    ],
  }),
  createLocationPage({
    type: "city",
    displayName: "Brisbane",
    slug: "car-hire-brisbane",
    seoTitle: "Car Hire Brisbane | Affordable Car Rental QLD | QLD Car Rental",
    seoDescription:
      "Rent a car in Brisbane from $69/day. Citywide pickup including CBD, South Brisbane and the Airport. 70+ vehicles, no hidden fees, free roadside assist.",
    region: "Brisbane",
    regionSlug: "brisbane",
    heroImage: DEFAULT_HERO_IMAGE,
    geo: { latitude: -27.4698, longitude: 153.0251 },
    address: brisbaneAddress,
    nearbyLocationSlugs: [
      "car-hire-brisbane-airport",
      "car-hire-brisbane-cbd",
      "car-hire-south-bank",
      "car-hire-gold-coast",
      "car-hire-sunshine-coast",
    ],
  }),
  createLocationPage({
    type: "airport",
    displayName: "Brisbane Airport",
    slug: "car-hire-brisbane-airport",
    seoTitle: "Car Hire Brisbane Airport (BNE) | Terminal Pickup | QLD Car Rental",
    seoDescription:
      "Hire car at Brisbane Airport (BNE), both terminals. No queues, no hidden fees, 24/7 collection. Economy to luxury from $35/day. Book in 60 seconds.",
    parentCity: "Brisbane",
    airportCode: "BNE",
    region: "Brisbane",
    regionSlug: "brisbane",
    heroImage: DEFAULT_HERO_IMAGE,
    geo: { latitude: -27.3942, longitude: 153.1218 },
    address: {
      streetAddress: "Brisbane Airport",
      addressLocality: "Brisbane Airport",
      addressRegion: "QLD",
      postalCode: "4008",
      addressCountry: "AU",
    },
    nearbyLocationSlugs: [
      "car-hire-brisbane",
      "car-hire-brisbane-cbd",
      "car-hire-south-bank",
      "car-hire-gold-coast-airport",
      "car-hire-sunshine-coast-airport",
    ],
  }),
  createLocationPage({
    type: "suburb",
    displayName: "Brisbane CBD",
    slug: "car-hire-brisbane-cbd",
    parentCity: "Brisbane",
    region: "Brisbane",
    regionSlug: "brisbane",
    heroImage: DEFAULT_HERO_IMAGE,
    geo: { latitude: -27.4679, longitude: 153.0281 },
    address: brisbaneAddress,
    nearbyLocationSlugs: [
      "car-hire-brisbane",
      "car-hire-south-bank",
      "car-hire-brisbane-airport",
      "car-hire-gold-coast",
      "car-hire-sunshine-coast",
    ],
  }),
  createLocationPage({
    type: "suburb",
    displayName: "South Bank",
    slug: "car-hire-south-bank",
    parentCity: "Brisbane",
    region: "Brisbane",
    regionSlug: "brisbane",
    heroImage: DEFAULT_HERO_IMAGE,
    geo: { latitude: -27.481, longitude: 153.0234 },
    address: {
      streetAddress: "South Bank",
      addressLocality: "South Brisbane",
      addressRegion: "QLD",
      postalCode: "4101",
      addressCountry: "AU",
    },
    nearbyLocationSlugs: [
      "car-hire-brisbane",
      "car-hire-brisbane-cbd",
      "car-hire-brisbane-airport",
      "car-hire-gold-coast",
      "car-hire-sunshine-coast",
    ],
  }),
  createLocationPage({
    type: "city",
    displayName: "Sunshine Coast",
    slug: "car-hire-sunshine-coast",
    region: "Sunshine Coast",
    regionSlug: "sunshine-coast",
    heroImage: DEFAULT_HERO_IMAGE,
    geo: { latitude: -26.65, longitude: 153.0667 },
    address: {
      streetAddress: "Sunshine Coast",
      addressLocality: "Sunshine Coast",
      addressRegion: "QLD",
      postalCode: "4558",
      addressCountry: "AU",
    },
    nearbyLocationSlugs: [
      "car-hire-sunshine-coast-airport",
      "car-hire-noosa",
      "car-hire-maroochydore",
      "car-hire-brisbane",
      "car-hire-gold-coast",
    ],
  }),
  createLocationPage({
    type: "airport",
    displayName: "Sunshine Coast Airport",
    slug: "car-hire-sunshine-coast-airport",
    parentCity: "Sunshine Coast",
    airportCode: "MCY",
    region: "Sunshine Coast",
    regionSlug: "sunshine-coast",
    heroImage: DEFAULT_HERO_IMAGE,
    geo: { latitude: -26.6033, longitude: 153.0911 },
    address: {
      streetAddress: "Sunshine Coast Airport",
      addressLocality: "Marcoola",
      addressRegion: "QLD",
      postalCode: "4564",
      addressCountry: "AU",
    },
    nearbyLocationSlugs: [
      "car-hire-sunshine-coast",
      "car-hire-maroochydore",
      "car-hire-noosa",
      "car-hire-brisbane-airport",
      "car-hire-gold-coast",
    ],
  }),
  createLocationPage({
    type: "city",
    displayName: "Noosa",
    slug: "car-hire-noosa",
    region: "Sunshine Coast",
    regionSlug: "sunshine-coast",
    heroImage: DEFAULT_HERO_IMAGE,
    geo: { latitude: -26.397, longitude: 153.089 },
    address: {
      streetAddress: "Noosa",
      addressLocality: "Noosa",
      addressRegion: "QLD",
      postalCode: "4567",
      addressCountry: "AU",
    },
    nearbyLocationSlugs: [
      "car-hire-sunshine-coast",
      "car-hire-sunshine-coast-airport",
      "car-hire-maroochydore",
      "car-hire-brisbane",
      "car-hire-gold-coast",
    ],
  }),
  createLocationPage({
    type: "suburb",
    displayName: "Maroochydore",
    slug: "car-hire-maroochydore",
    parentCity: "Sunshine Coast",
    region: "Sunshine Coast",
    regionSlug: "sunshine-coast",
    heroImage: DEFAULT_HERO_IMAGE,
    geo: { latitude: -26.652, longitude: 153.09 },
    address: {
      streetAddress: "Maroochydore",
      addressLocality: "Maroochydore",
      addressRegion: "QLD",
      postalCode: "4558",
      addressCountry: "AU",
    },
    nearbyLocationSlugs: [
      "car-hire-sunshine-coast",
      "car-hire-sunshine-coast-airport",
      "car-hire-noosa",
      "car-hire-brisbane",
      "car-hire-gold-coast",
    ],
  }),
  createLocationPage({
    type: "city",
    displayName: "Cairns",
    slug: "car-hire-cairns",
    region: "Cairns & Tropical North",
    regionSlug: "cairns",
    heroImage: DEFAULT_HERO_IMAGE,
    geo: { latitude: -16.9186, longitude: 145.7781 },
    address: {
      streetAddress: "Cairns",
      addressLocality: "Cairns",
      addressRegion: "QLD",
      postalCode: "4870",
      addressCountry: "AU",
    },
    nearbyLocationSlugs: [
      "car-hire-cairns-airport",
      "car-hire-port-douglas",
      "car-hire-sunshine-coast",
      "car-hire-brisbane",
      "car-hire-gold-coast",
    ],
  }),
  createLocationPage({
    type: "airport",
    displayName: "Cairns Airport",
    slug: "car-hire-cairns-airport",
    parentCity: "Cairns",
    airportCode: "CNS",
    region: "Cairns & Tropical North",
    regionSlug: "cairns",
    heroImage: DEFAULT_HERO_IMAGE,
    geo: { latitude: -16.8858, longitude: 145.7553 },
    address: {
      streetAddress: "Cairns Airport",
      addressLocality: "Aeroglen",
      addressRegion: "QLD",
      postalCode: "4870",
      addressCountry: "AU",
    },
    nearbyLocationSlugs: [
      "car-hire-cairns",
      "car-hire-port-douglas",
      "car-hire-sunshine-coast-airport",
      "car-hire-brisbane-airport",
      "car-hire-gold-coast",
    ],
  }),
  createLocationPage({
    type: "city",
    displayName: "Port Douglas",
    slug: "car-hire-port-douglas",
    region: "Cairns & Tropical North",
    regionSlug: "cairns",
    heroImage: DEFAULT_HERO_IMAGE,
    geo: { latitude: -16.4846, longitude: 145.4658 },
    address: {
      streetAddress: "Port Douglas",
      addressLocality: "Port Douglas",
      addressRegion: "QLD",
      postalCode: "4877",
      addressCountry: "AU",
    },
    nearbyLocationSlugs: [
      "car-hire-cairns",
      "car-hire-cairns-airport",
      "car-hire-sunshine-coast",
      "car-hire-brisbane",
      "car-hire-gold-coast",
    ],
  }),
  createLocationPage({
    type: "city",
    displayName: "Townsville",
    slug: "car-hire-townsville",
    region: "Townsville & North Queensland",
    regionSlug: "townsville",
    heroImage: DEFAULT_HERO_IMAGE,
    geo: { latitude: -19.2589, longitude: 146.8169 },
    address: {
      streetAddress: "Townsville",
      addressLocality: "Townsville",
      addressRegion: "QLD",
      postalCode: "4810",
      addressCountry: "AU",
    },
    nearbyLocationSlugs: [
      "car-hire-townsville-airport",
      "car-hire-cairns",
      "car-hire-brisbane",
      "car-hire-sunshine-coast",
      "car-hire-gold-coast",
    ],
  }),
  createLocationPage({
    type: "airport",
    displayName: "Townsville Airport",
    slug: "car-hire-townsville-airport",
    parentCity: "Townsville",
    airportCode: "TSV",
    region: "Townsville & North Queensland",
    regionSlug: "townsville",
    heroImage: DEFAULT_HERO_IMAGE,
    geo: { latitude: -19.2525, longitude: 146.7653 },
    address: {
      streetAddress: "Townsville Airport",
      addressLocality: "Garbutt",
      addressRegion: "QLD",
      postalCode: "4814",
      addressCountry: "AU",
    },
    nearbyLocationSlugs: [
      "car-hire-townsville",
      "car-hire-cairns-airport",
      "car-hire-brisbane-airport",
      "car-hire-sunshine-coast",
      "car-hire-gold-coast",
    ],
  }),
  createLocationPage({
    type: "city",
    displayName: "Toowoomba",
    slug: "car-hire-toowoomba",
    region: "Toowoomba & Darling Downs",
    regionSlug: "toowoomba",
    heroImage: DEFAULT_HERO_IMAGE,
    geo: { latitude: -27.5598, longitude: 151.9507 },
    address: {
      streetAddress: "Toowoomba",
      addressLocality: "Toowoomba",
      addressRegion: "QLD",
      postalCode: "4350",
      addressCountry: "AU",
    },
    nearbyLocationSlugs: [
      "car-hire-toowoomba-wellcamp-airport",
      "car-hire-brisbane",
      "car-hire-brisbane-airport",
      "car-hire-gold-coast",
      "car-hire-sunshine-coast",
    ],
  }),
  createLocationPage({
    type: "airport",
    displayName: "Toowoomba Wellcamp Airport",
    slug: "car-hire-toowoomba-wellcamp-airport",
    parentCity: "Toowoomba",
    airportCode: "WTB",
    region: "Toowoomba & Darling Downs",
    regionSlug: "toowoomba",
    heroImage: DEFAULT_HERO_IMAGE,
    geo: { latitude: -27.5583, longitude: 151.7933 },
    address: {
      streetAddress: "Toowoomba Wellcamp Airport",
      addressLocality: "Wellcamp",
      addressRegion: "QLD",
      postalCode: "4350",
      addressCountry: "AU",
    },
    nearbyLocationSlugs: [
      "car-hire-toowoomba",
      "car-hire-brisbane",
      "car-hire-brisbane-airport",
      "car-hire-gold-coast",
      "car-hire-sunshine-coast",
    ],
  }),
]

export const locationRegionCards: LocationRegionCard[] = [
  {
    name: "Gold Coast",
    slug: "gold-coast",
    description: "Car hire across beach suburbs, hotels, attractions, and Gold Coast Airport.",
    featuredLocationSlug: "car-hire-gold-coast",
  },
  {
    name: "Brisbane",
    slug: "brisbane",
    description: "Pickup options for Brisbane CBD, South Bank, airport arrivals, and business travel.",
    featuredLocationSlug: "car-hire-brisbane",
  },
  {
    name: "Sunshine Coast",
    slug: "sunshine-coast",
    description: "Coastal rental options around Maroochydore, Noosa, and Sunshine Coast Airport.",
    featuredLocationSlug: "car-hire-sunshine-coast",
  },
  {
    name: "Cairns & Tropical North",
    slug: "cairns",
    description: "Cairns, airport, reef, rainforest, and Port Douglas car hire support.",
    featuredLocationSlug: "car-hire-cairns",
  },
  {
    name: "Townsville & North Queensland",
    slug: "townsville",
    description: "Townsville city and airport rental options for North Queensland travel.",
    featuredLocationSlug: "car-hire-townsville",
  },
  {
    name: "Toowoomba & Darling Downs",
    slug: "toowoomba",
    description: "Regional car hire for Toowoomba, Wellcamp Airport, and inland Queensland.",
    featuredLocationSlug: "car-hire-toowoomba",
  },
]

export const locationFaqs: LocationFaq[] = [
  {
    question: "Can I pick up a hire car across the Gold Coast?",
    answer:
      "Yes. QLD Car Rental supports Gold Coast pickup and delivery options including Arundel, Broadbeach, Surfers Paradise, Southport, Burleigh Heads, Coolangatta, and Gold Coast Airport.",
  },
  {
    question: "Do you offer airport collection?",
    answer:
      "Gold Coast Airport collection can be arranged when vehicle availability, booking time, and pickup details are confirmed with the team.",
  },
  {
    question: "Is delivery available to hotels or apartments?",
    answer:
      "Yes. Free delivery is available in major city areas, subject to vehicle availability and booking details.",
  },
  {
    question: "Can I return the vehicle to a different location?",
    answer:
      "One-way return options may be available for selected Queensland locations. Contact the team before booking so the pickup and return plan can be confirmed.",
  },
  {
    question: "Which locations have the fastest availability?",
    answer:
      "Arundel and Broadbeach usually have the fastest availability, with additional Gold Coast pickup options depending on vehicle location and booking time.",
  },
  {
    question: "How do I confirm the nearest pickup point?",
    answer:
      "Call QLD Car Rental or send your travel details online. The team will confirm the nearest practical pickup point for your dates and vehicle type.",
  },
]

export function getLocationHref(slug: string) {
  return `/${slug}`
}

export function getLocationsHubHref() {
  return "/locations"
}

export function getLocationBySlug(slug: string) {
  return locationPages.find((location) => location.slug === slug.toLowerCase()) ?? null
}

export function getAllLocationEntries() {
  return [...locationPages].sort((a, b) => a.displayName.localeCompare(b.displayName))
}

export function getNearbyLocations(location: LocationPageConfig) {
  return location.nearbyLocationSlugs
    .map((slug) => getLocationBySlug(slug))
    .filter((nearbyLocation): nearbyLocation is LocationPageConfig => Boolean(nearbyLocation))
    .slice(0, 6)
}

export function getLegacyLocationRedirect(slug: string) {
  const normalizedSlug = slug.toLowerCase()
  const exactLocation = getLocationBySlug(normalizedSlug)

  if (exactLocation) {
    return getLocationHref(exactLocation.slug)
  }

  const legacyMatch = locationPages.find((location) => {
    const unprefixedSlug = location.slug.replace(/^car-hire-/, "")
    return unprefixedSlug === normalizedSlug
  })

  return legacyMatch ? getLocationHref(legacyMatch.slug) : null
}
