export const FIXED_CAR_TYPES = [
  {
    slug: "economy-cars",
    label: "Economy Cars",
    icon: "economy",
    aliases: ["economy", "economy cars"],
  },
  {
    slug: "hatchback-cars",
    label: "Hatchback Cars",
    icon: "hatchback",
    aliases: ["hatchback", "hatchback cars"],
  },
  {
    slug: "sedan-cars",
    label: "Sedan Cars",
    icon: "sedan",
    aliases: ["sedan", "sedan cars", "midsize", "midsize cars"],
  },
  {
    slug: "suv-cars",
    label: "SUV Cars",
    icon: "suv",
    aliases: ["suv", "suv cars", "sport utility vehicle"],
  },
  {
    slug: "luxury-cars",
    label: "Luxury Cars",
    icon: "luxury",
    aliases: ["luxury", "luxury cars", "premium"],
  },
] as const

export type FixedCarType = (typeof FIXED_CAR_TYPES)[number]
export type FixedCarTypeSlug = FixedCarType["slug"]
export type FixedCarTypeLabel = FixedCarType["label"]

export const FIXED_CAR_TYPE_LABELS = FIXED_CAR_TYPES.map((type) => type.label) as [
  FixedCarTypeLabel,
  ...FixedCarTypeLabel[],
]

export function getFixedCarTypeBySlug(slug?: string | null) {
  if (!slug) {
    return null
  }

  return FIXED_CAR_TYPES.find((type) => type.slug === slug) ?? null
}

export function normalizeCarType(value?: string | null) {
  if (!value) {
    return FIXED_CAR_TYPES[0]
  }

  const normalizedValue = value.trim().toLowerCase()

  return (
    FIXED_CAR_TYPES.find(
      (type) =>
        type.slug === normalizedValue ||
        type.label.toLowerCase() === normalizedValue ||
        type.aliases.some((alias) => alias === normalizedValue)
    ) ?? FIXED_CAR_TYPES[0]
  )
}
