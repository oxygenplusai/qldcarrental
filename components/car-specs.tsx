import { Car as CarIcon, Gauge, Battery, Bluetooth, Radio, Usb, Users, Briefcase, Navigation, Sun, Camera, ParkingCircle, Settings } from "lucide-react"

interface CarSpecsProps {
  specs: {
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
}

const specItems = [
  { key: "unlimitedMileage", label: "Unlimited Mileage", icon: Gauge },
  { key: "type", label: "Type", icon: CarIcon },
  { key: "mileage", label: "Mileage", icon: Gauge },
  { key: "engineSize", label: "Engine Size", icon: Battery },
  { key: "bluetooth", label: "Bluetooth", icon: Bluetooth },
  { key: "cruiseControl", label: "Cruise Control", icon: Gauge },
  { key: "aux", label: "AUX", icon: Radio },
  { key: "usb", label: "USB", icon: Usb },
  { key: "seatingCapacity", label: "Seating Capacity", icon: Users },
  { key: "luggage", label: "Luggage", icon: Briefcase },
  { key: "navigation", label: "Navigation", icon: Navigation },
  { key: "sunRoof", label: "Sun Roof", icon: Sun },
  { key: "reverseCamera", label: "Reverse Camera", icon: Camera },
  { key: "parkingSensor", label: "Parking Sensor", icon: ParkingCircle },
]

export function CarSpecs({ specs }: CarSpecsProps) {
  const desktopColumns = 4
  const mobileColumns = 2
  const lastDesktopRowStart = Math.floor((specItems.length - 1) / desktopColumns) * desktopColumns
  const lastMobileRowStart = Math.floor((specItems.length - 1) / mobileColumns) * mobileColumns

  return (
    <div className="card-premium h-full overflow-hidden">
      <div className="flex items-center gap-2 px-4 sm:px-5 py-3 bg-gradient-to-r from-car-yellow/10 to-transparent border-b border-gray-100">
        <Settings className="h-4 w-4 text-car-yellow" />
        <h3 className="font-semibold text-gray-800 text-sm">Specifications</h3>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4">
        {specItems.map((item, index) => {
          const Icon = item.icon
          const value = specs[item.key as keyof typeof specs]
          const isLastDesktopRow = index >= lastDesktopRowStart
          const isLastMobileRow = index >= lastMobileRowStart
          const isLastInDesktopRow = (index + 1) % desktopColumns === 0
          const isLastInMobileRow = (index + 1) % mobileColumns === 0
          return (
            <div
              key={item.key}
              className={`p-3 sm:p-4 flex items-center gap-2.5 ${
                !isLastDesktopRow ? "sm:border-b border-gray-100" : ""
              } ${!isLastDesktopRow && !isLastMobileRow ? "max-sm:border-b border-gray-100" : ""} ${
                !isLastInDesktopRow ? "sm:border-r border-gray-100" : ""
              } ${!isLastInMobileRow ? "border-r border-gray-100 sm:border-r-0" : ""}`}
            >
              <div className="w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center flex-shrink-0">
                <Icon className="h-4 w-4 text-gray-500" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] sm:text-xs text-gray-400 uppercase tracking-wide">{item.label}</p>
                <p className="font-medium text-xs sm:text-sm text-gray-800 truncate">{value}</p>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

