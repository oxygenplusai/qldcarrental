export const reservationLocationOptions = [
  "Surfers Paradise",
  "Broadbeach",
  "Coomera",
  "Tweed Heads",
  "Southport",
  "Brisbane",
  "Arundel",
  "Burleigh Heads",
] as const

export function isReservationLocation(value: string): value is (typeof reservationLocationOptions)[number] {
  return reservationLocationOptions.some((location) => location === value)
}
