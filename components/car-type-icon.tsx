import type { SVGProps } from "react"
import type { FixedCarType } from "@/lib/car-types"

interface CarTypeIconProps extends SVGProps<SVGSVGElement> {
  type: FixedCarType["icon"]
}

function CarWheels() {
  return (
    <>
      <circle cx="18" cy="24" r="3.5" />
      <circle cx="46" cy="24" r="3.5" />
    </>
  )
}

export function CarTypeIcon({ type, ...props }: CarTypeIconProps) {
  return (
    <svg
      viewBox="0 0 64 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {type === "economy" ? (
        <>
          <path d="M8 22h6l4-7h18l8 7h6" />
          <path d="M16 15l5-4h10l5 4" />
          <path d="M12 22h40a4 4 0 0 1 4 4v1H8v-1a4 4 0 0 1 4-4Z" />
          <CarWheels />
        </>
      ) : null}

      {type === "hatchback" ? (
        <>
          <path d="M8 22h7l4-7h18l7 7h8" />
          <path d="M18 15l6-5h12l7 5" />
          <path d="M13 22h39a4 4 0 0 1 4 4v1H9v-1a4 4 0 0 1 4-4Z" />
          <path d="M43 15v7" />
          <CarWheels />
        </>
      ) : null}

      {type === "sedan" ? (
        <>
          <path d="M8 22h7l5-7h21l7 7h8" />
          <path d="M18 15l7-5h14l6 5" />
          <path d="M12 22h42a4 4 0 0 1 4 4v1H8v-1a4 4 0 0 1 4-4Z" />
          <path d="M41 15l4 7" />
          <CarWheels />
        </>
      ) : null}

      {type === "suv" ? (
        <>
          <path d="M7 22h8l4-8h21l9 8h8" />
          <path d="M17 14l5-4h17l8 4" />
          <path d="M11 22h43a4 4 0 0 1 4 4v1H7v-1a4 4 0 0 1 4-4Z" />
          <path d="M43 14v8" />
          <CarWheels />
        </>
      ) : null}

      {type === "luxury" ? (
        <>
          <path d="M7 22h8l5-7h24l8 7h5" />
          <path d="M17 15l8-5h16l7 5" />
          <path d="M10 22h44a4 4 0 0 1 4 4v1H6v-1a4 4 0 0 1 4-4Z" />
          <path d="M27 10h10" />
          <CarWheels />
        </>
      ) : null}
    </svg>
  )
}
