import { Truck, XCircle, Gift, Headphones, CreditCard, CheckCircle } from "lucide-react"

interface CarIncludesProps {
  includes: {
    securityAmount: string
    deliveryCharges: string
    freeCancellation: string
    freeDelivery30Days: string
    support24x7: string
    paymentType: string
  }
}

const includesItems = [
  { key: "deliveryCharges", label: "Delivery Charges", icon: Truck },
  { key: "freeCancellation", label: "Free Cancellation", icon: XCircle },
  { key: "freeDelivery30Days", label: "Free Delivery 30+ Days", icon: Gift },
  { key: "support24x7", label: "24/7 Support", icon: Headphones },
  { key: "paymentType", label: "Payment Type", icon: CreditCard },
]

export function CarIncludes({ includes }: CarIncludesProps) {
  return (
    <div className="card-premium flex h-full flex-col overflow-hidden">
      <div className="flex items-center gap-2 border-b border-car-yellow/10 bg-gradient-to-r from-car-yellow/10 to-transparent px-4 py-3 sm:px-5">
        <CheckCircle className="h-4 w-4 text-car-red" />
        <h3 className="text-sm font-semibold text-gray-900">What&apos;s Included</h3>
      </div>
      <div className="grid flex-1 content-start grid-cols-1 gap-2.5 p-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        {includesItems.map((item) => {
          const Icon = item.icon
          const value = formatIncludeValue(item.key, includes[item.key as keyof typeof includes])
          return (
            <div
              key={item.key}
              className="flex min-w-0 items-start gap-3 rounded-xl border border-car-yellow/10 bg-car-yellow/[0.03] p-3"
            >
              <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-car-yellow/10">
                <Icon className="h-4 w-4 text-car-red" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-medium uppercase leading-snug tracking-wide text-gray-400">{item.label}</p>
                <p className="mt-0.5 break-words text-sm font-semibold leading-snug text-gray-900">{value}</p>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function formatIncludeValue(key: string, value: string) {
  if (key === "deliveryCharges" && value.trim() === "$50") {
    return "Up to $99"
  }

  return value
}
