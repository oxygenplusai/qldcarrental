import { ChevronDown, MapPin } from "lucide-react"

export function TopBar() {
  return (
    <div className="bg-neutral-100 text-sm text-neutral-900">
      <div className="container mx-auto flex h-11 items-center justify-end px-4">
        <div className="flex items-center gap-5">
          <button className="flex items-center gap-2 transition-colors hover:text-car-yellow">
            <MapPin className="h-5 w-5 text-neutral-500" />
            <span>Queensland, Australia</span>
            <ChevronDown className="h-4 w-4" />
          </button>
          <button className="hidden items-center gap-2 transition-colors hover:text-car-yellow sm:flex">
            <span>USD / ENG</span>
            <ChevronDown className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  )
}


