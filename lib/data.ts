export interface Car {
  id: string
  slug: string
  name: string
  category: string
  image: string
  featured: boolean
  prices: {
    monthly: { old: number; new: number }
    weekly: { old: number; new: number }
    daily: { old: number; new: number }
  }
  specs?: {
    unlimitedMileage: string
    type: string
    mileage: string
    engineSize: string
    bluetooth: string
    cruiseControl: string
    aux: string
    usb: string
    seatingCapacity: string
    luggage: string
    navigation: string
    sunRoof: string
    reverseCamera: string
    parkingSensor: string
  }
  includes?: {
    securityAmount: string
    deliveryCharges: string
    freeCancellation: string
    freeDelivery30Days: string
    support24x7: string
    paymentType: string
  }
  description?: string
}

export interface Brand {
  id: string
  name: string
  logo: string
}

export interface Promotion {
  id: string
  title: string
  subtitle: string
  image: string
  bgColor: string
}

export interface FAQ {
  id: string
  question: string
  answer: string
}

export interface Service {
  id: string
  title: string
  description: string
  icon: string
}

export const cars: Car[] = [
  {
    id: "1",
    slug: "mg-3-2025",
    name: "MG 3 2025",
    category: "Economy Cars",
    image: "https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?w=600&h=400&fit=crop",
    featured: true,
    prices: {
      monthly: { old: 2300, new: 1750 },
      weekly: { old: 770, new: 510 },
      daily: { old: 115, new: 75 },
    },
    specs: {
      unlimitedMileage: "No",
      type: "Hatchback",
      mileage: "200 KM",
      engineSize: "1.5 L",
      bluetooth: "Yes",
      cruiseControl: "No",
      aux: "Yes",
      usb: "Yes",
      seatingCapacity: "5 Seater",
      luggage: "1",
      navigation: "No",
      sunRoof: "Yes",
      reverseCamera: "No",
      parkingSensor: "Yes Optional",
    },
    includes: {
      securityAmount: "AUD 1000 or 1500",
      deliveryCharges: "40 to 150 AUD",
      freeCancellation: "Yes",
      freeDelivery30Days: "Yes",
      support24x7: "No",
      paymentType: "Credit Card & Cash",
    },
    description: "The MG 3 2025 is a stylish and fuel-efficient hatchback perfect for navigating Queensland's busy streets. With its compact size, modern features, and impressive fuel economy, it's ideal for daily commutes and city driving. The car comes equipped with essential amenities including Bluetooth connectivity, USB ports, and parking sensors for your convenience. Whether you're a tourist exploring Queensland or a resident needing reliable transportation, the MG 3 2025 offers excellent value for money without compromising on comfort or style.",
  },
  {
    id: "2",
    slug: "geely-gx3-pro-2026",
    name: "Geely GX3 Pro 2026",
    category: "Economy Cars",
    image: "https://images.unsplash.com/photo-1583121274602-3e2820c69888?w=600&h=400&fit=crop",
    featured: true,
    prices: {
      monthly: { old: 2500, new: 1299 },
      weekly: { old: 700, new: 430 },
      daily: { old: 95, new: 65 },
    },
  },
  {
    id: "3",
    slug: "mg-3-2026",
    name: "MG 3 2026",
    category: "Economy Cars",
    image: "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=600&h=400&fit=crop",
    featured: false,
    prices: {
      monthly: { old: 2400, new: 1999 },
      weekly: { old: 650, new: 449 },
      daily: { old: 100, new: 60 },
    },
  },
  {
    id: "4",
    slug: "geely-emgrand-2025",
    name: "Geely Emgrand 2025",
    category: "Economy Cars",
    image: "https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=600&h=400&fit=crop",
    featured: true,
    prices: {
      monthly: { old: 2800, new: 1999 },
      weekly: { old: 800, new: 430 },
      daily: { old: 100, new: 69 },
    },
  },
  {
    id: "5",
    slug: "geely-emgrand-2026",
    name: "Geely Emgrand 2026",
    category: "Economy Cars",
    image: "https://images.unsplash.com/photo-1542362567-b07e54358753?w=600&h=400&fit=crop",
    featured: false,
    prices: {
      monthly: { old: 3000, new: 2449 },
      weekly: { old: 900, new: 585 },
      daily: { old: 150, new: 75 },
    },
  },
]

export const signatureCars = cars.slice(0, 4)

export const brands: Brand[] = [
  { id: "1", name: "Mitsubishi", logo: "/brands/mitsubishi.svg" },
  { id: "2", name: "Nissan", logo: "/brands/nissan.svg" },
  { id: "3", name: "Peugeot", logo: "/brands/peugeot.svg" },
  { id: "4", name: "Toyota", logo: "/brands/toyota.svg" },
  { id: "5", name: "MG", logo: "/brands/mg.svg" },
  { id: "6", name: "Geely", logo: "/brands/geely.svg" },
  { id: "7", name: "Chevrolet", logo: "/brands/chevrolet.svg" },
  { id: "8", name: "GMC", logo: "/brands/gmc.svg" },
]

export const promotions: Promotion[] = [
  {
    id: "1",
    title: "Starting Monthly Rental AUD 1499",
    subtitle: "Rent A Car Without Deposit",
    image: "https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=600&h=400&fit=crop",
    bgColor: "bg-gradient-to-r from-yellow-400 to-yellow-500",
  },
  {
    id: "2",
    title: "Special Offer For Tourist Only",
    subtitle: "Exclusive rates for visitors",
    image: "https://images.unsplash.com/photo-1502877338535-766e1452684a?w=600&h=400&fit=crop",
    bgColor: "bg-gradient-to-r from-[#0F4C81] to-[#1D6FB8]",
  },
  {
    id: "3",
    title: "Book Your Favourite Car Now for a Month",
    subtitle: "Long term rental deals",
    image: "https://images.unsplash.com/photo-1493238792000-8113da705763?w=600&h=400&fit=crop",
    bgColor: "bg-gradient-to-r from-gray-800 to-gray-900",
  },
]

export const faqs: FAQ[] = [
  {
    id: "1",
    question: "Why choose Queensland Car Rental over airport rentals?",
    answer: "We offer a more personalized experience without the long airport queues and hidden terminal fees. Our diverse fleet ranges from budget-friendly compacts to exotic supercars, ensuring you get the exact vehicle you want, delivered right to your local Gold Coast location or hotel.",
  },
  {
    id: "2",
    question: "Do you offer hotel delivery in Surfers Paradise?",
    answer: "Yes! While we don't have an airport desk, we specialize in local convenience. we can arrange vehicle delivery and pickup at major hotels and residences across Surfers Paradise, Broadbeach, and Southport.",
  },
  {
    id: "3",
    question: "What documents do I need to rent a car?",
    answer: "You will need a valid open driver’s license (in English or with a certified translation) and a credit card for the security bond. Age requirements vary depending on whether you are renting a standard vehicle or a prestige model.",
  },
  {
    id: "4",
    question: "How much does it cost to rent a car for a month?",
    answer: "We offer significant discounts for long-term rentals and monthly hires.",
  },
]

export const services: Service[] = [
  {
    id: "1",
    title: "Hotel & Local Delivery",
    description:
      "We bring the car to you. Enjoy convenient delivery and pickup services directly to your Gold Coast hotel or residence.",
    icon: "map-pin",
  },
  {
    id: "2",
    title: "Monthly Car Hire",
    description:
      "Competitive long-term rates for extended stays. Flexible plans designed for locals and seasonal visitors with no hidden fees.",
    icon: "calendar",
  },
  {
    id: "3",
    title: "Exotic & Luxury Hire",
    description:
      "Experience the Gold Coast in style. Our prestige collection includes supercars, convertibles, and high-end European sedans.",
    icon: "star",
  },
  {
    id: "4",
    title: "Special Occasions",
    description:
      "Make an entrance. We provide immaculate vehicles for weddings, formal events, and corporate VIP transport across the Coast.",
    icon: "briefcase",
  },
]

export const carCategories = [
  { id: "economy", name: "Economy Cars", icon: "car" },
  { id: "midsize", name: "Midsize Cars", icon: "car" },
  { id: "suv", name: "SUV Cars", icon: "car" },
  { id: "luxury", name: "Luxury Cars", icon: "sparkles" },
]
