import { Calendar } from "lucide-react"

interface PriceTableProps {
  prices: {
    monthly: { old: number; new: number }
    weekly: { old: number; new: number }
    daily: { old: number; new: number }
  }
}

export function PriceTable({ prices }: PriceTableProps) {
  const pricingItems = [
    { label: "Monthly", ...prices.monthly },
    { label: "Weekly", ...prices.weekly },
    { label: "Daily", ...prices.daily },
  ]

  return (
    <div className="card-premium overflow-hidden">
      <div className="flex items-center gap-2 px-4 sm:px-5 py-3 bg-gradient-to-r from-car-yellow/10 to-transparent border-b border-gray-100">
        <Calendar className="h-4 w-4 text-car-yellow" />
        <h3 className="font-semibold text-gray-800 text-sm">Pricing</h3>
      </div>
      <div className="grid grid-cols-3 divide-x divide-gray-100">
        {pricingItems.map((item) => (
          <div key={item.label} className="p-3 sm:p-4 text-center">
            <p className="text-xs text-gray-500 mb-1.5">{item.label}</p>
            <p className="text-xs text-gray-400 line-through">AUD {item.old}</p>
            <p className="text-base sm:text-lg font-bold text-car-red">AUD {item.new}</p>
          </div>
        ))}
      </div>
    </div>
  )
}


