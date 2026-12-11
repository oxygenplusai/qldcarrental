"use client"

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import Image from "next/image"
import Link from "next/link"
import PhoneInput, {
  getCountries,
  type Country,
  type Value as PhoneNumberValue,
} from "react-phone-number-input"
import flags from "react-phone-number-input/flags"
import countryLabels from "react-phone-number-input/locale/en.json"
import {
  Armchair,
  ArrowLeft,
  Baby,
  Briefcase,
  CalendarClock,
  Check,
  CreditCard,
  MapPin,
  ShieldCheck,
  Tag,
  UserPlus,
  UserRound,
  type LucideIcon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { buildCarImageAltText } from "@/lib/seo/car-image-alt"
import { resolveMediaUrl } from "@/lib/media-url"
import { reservationLocationOptions } from "@/lib/reservation-options"
import {
  addDaysToDateInput,
  addMonthsToDateInput,
  MAX_ADVANCE_BOOKING_MONTHS,
  MAX_RETURN_DATE_ADVANCE_DAYS,
  MINIMUM_RENTAL_DAYS,
} from "@/lib/validation/pricing"
import type { CarDetailData } from "@/lib/types"

type ReservationStep = 1 | 2 | 3
type CoverageOption = "none" | "full"
type PaymentPreference = "full" | "partial"
type ExtraBilling = "per day" | "one-time" | "placeholder"
type QuoteStatus = "idle" | "loading" | "ready" | "error"
type CheckoutSessionCreateStatus = "idle" | "loading" | "ready" | "error"

interface ReservationPageClientProps {
  car: CarDetailData
}

interface OptionalExtra {
  id: string
  name: string
  description: string
  price: number
  billing: ExtraBilling
  icon: LucideIcon
}

interface ReservationPricingQuote {
  currency: "AUD"
  carId: string
  rentalDays: number
  rateType: "DAILY" | "WEEKLY" | "MONTHLY"
  baseRateCents: number
  rentalSubtotalCents: number
  dailyRateCents: number
  baseRentalSubtotalCents: number
  discountedBaseRentalSubtotalCents: number
  coupon: {
    code: string
    discountType: "PERCENTAGE" | "FIXED_AMOUNT"
    percentageOffBasisPoints: number | null
    fixedAmountCents: number | null
  } | null
  couponDiscountCents: number
  extras: Array<{
    id: string
    slug: string
    name: string
    pricingType: "PER_DAY" | "ONE_TIME"
    unitAmountCents: number
    quantity: number
    lineTotalCents: number
  }>
  extrasTotalCents: number
  coverage: {
    option: "STANDARD_EXCESS" | "EXCESS_REDUCTION"
    label: string
    lineTotalCents: number
  }
  coverageTotalCents: number
  subtotalExGstCents: number
  gstRatePercent: 10
  gstCents: number
  totalIncGstCents: number
  grandTotalCents: number
  amountDueNowCents: number
  remainingBalanceCents: number
  paymentOption: "FULL" | "DEPOSIT_25"
}

interface CheckoutSessionResponse {
  checkoutSession: {
    id: string
    confirmationNumber: string
    status: "PENDING" | "PAYMENT_STARTED"
    expiresAt: string
  }
  quote: ReservationPricingQuote
}

interface PaymentCheckoutResponse {
  checkoutUrl: string
  checkoutSession: {
    id: string
    confirmationNumber: string
    status: "PAYMENT_STARTED"
    expiresAt: string
  }
  payment: {
    provider: "STRIPE"
    environment: "test" | "live"
  }
}

interface CustomerDetailsState {
  fullName: string
  email: string
  city: string
  addressLine: string
  comments: string
}

const countryNameLabels = countryLabels as Record<string, string>
const countryOfOriginOptions = getCountries()
  .map((country) => ({
    code: country,
    name: countryNameLabels[country] ?? country,
  }))
  .sort((firstCountry, secondCountry) => firstCountry.name.localeCompare(secondCountry.name))

const optionalExtras: OptionalExtra[] = [
  {
    id: "additional-driver",
    name: "Additional driver",
    description: "Add an approved driver for the car",
    price: 9.9,
    billing: "per day",
    icon: UserPlus,
  },
  {
    id: "delivery-pickup",
    name: "Delivery / pickup service",
    description: "Final quote depends on location",
    price: 99,
    billing: "placeholder",
    icon: MapPin,
  },
  {
    id: "baby-seat-rear",
    name: "Baby Seat Rear (0-9 kg)",
    description: "Rear-facing baby seat for infants",
    price: 19,
    billing: "per day",
    icon: Baby,
  },
  {
    id: "baby-seat-forward",
    name: "Baby Seat Forward (9-18 kg)",
    description: "Forward-facing baby seat for toddlers",
    price: 19,
    billing: "per day",
    icon: Armchair,
  },
  {
    id: "child-booster-seat",
    name: "Child Booster Seat (18 kg +)",
    description: "Booster seat for older children",
    price: 19,
    billing: "per day",
    icon: Briefcase,
  },
]

const reservationSteps: Array<{ id: ReservationStep; title: string; description: string }> = [
  { id: 1, title: "Rental Details", description: "Dates, location, extras" },
  { id: 2, title: "Review & Details", description: "Driver details and total" },
  { id: 3, title: "Payment", description: "" },
]

const wholeCurrencyFormatter = new Intl.NumberFormat("en-AU", { maximumFractionDigits: 0 })
const decimalCurrencyFormatter = new Intl.NumberFormat("en-AU", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})
const businessTimeZone = "Australia/Brisbane"
const businessDateFormatter = new Intl.DateTimeFormat("en-AU", {
  timeZone: businessTimeZone,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
})
const businessTimeFormatter = new Intl.DateTimeFormat("en-AU", {
  timeZone: businessTimeZone,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
})
const dayInMs = 24 * 60 * 60 * 1000
const reservationPanelClass = "overflow-hidden rounded-lg border border-car-yellow/15 bg-white shadow-sm"

function formatCurrency(value: number) {
  const formatter = Number.isInteger(value) ? wholeCurrencyFormatter : decimalCurrencyFormatter

  return `AUD ${formatter.format(value)}`
}

function formatCents(value: number) {
  return formatCurrency(value / 100)
}

function formatExtraBilling(billing: ExtraBilling) {
  if (billing === "per day") {
    return "/ day"
  }

  if (billing === "one-time") {
    return "/ one-time"
  }

  return "quoted service"
}

function formatDateInput(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")

  return `${year}-${month}-${day}`
}

function formatBusinessDateInput(date: Date) {
  const parts = businessDateFormatter.formatToParts(date)
  const year = parts.find((part) => part.type === "year")?.value
  const month = parts.find((part) => part.type === "month")?.value
  const day = parts.find((part) => part.type === "day")?.value

  return year && month && day ? `${year}-${month}-${day}` : formatDateInput(date)
}

function formatBusinessTimeInput(date: Date) {
  const parts = businessTimeFormatter.formatToParts(date)
  const hours = parts.find((part) => part.type === "hour")?.value ?? "00"
  const minutes = parts.find((part) => part.type === "minute")?.value ?? "00"

  return `${hours}:${minutes}`
}

function getDefaultPickupDateTime(date: Date) {
  const pickupDate = new Date(date)
  pickupDate.setHours(pickupDate.getHours() + 1, 0, 0, 0)

  return {
    date: formatBusinessDateInput(pickupDate),
    time: formatBusinessTimeInput(pickupDate),
  }
}

function getNextDayDateInput(dateValue: string) {
  return addDaysToDateInput(dateValue, 1)
}

function clampDateInput(dateValue: string, minDate: string, maxDate?: string) {
  if (!dateValue) {
    return minDate
  }

  if (minDate && dateValue < minDate) {
    return minDate
  }

  if (maxDate && dateValue > maxDate) {
    return maxDate
  }

  return dateValue
}

function getRentalDays(pickupDate: string, returnDate: string) {
  if (!pickupDate || !returnDate) {
    return 1
  }

  const pickupTime = new Date(`${pickupDate}T00:00:00`).getTime()
  const returnTime = new Date(`${returnDate}T00:00:00`).getTime()

  if (Number.isNaN(pickupTime) || Number.isNaN(returnTime) || returnTime <= pickupTime) {
    return 1
  }

  return Math.max(1, Math.ceil((returnTime - pickupTime) / dayInMs))
}

function formatDurationLabel(rentalDays: number) {
  return `${rentalDays} ${rentalDays === 1 ? "day" : "days"}`
}

function getSelectedExtraLabel(quote: ReservationPricingQuote | null, selectedExtraItems: OptionalExtra[]) {
  if (quote) {
    return quote.extras.length > 0 ? quote.extras.map((extra) => extra.name).join(", ") : "None selected"
  }

  return selectedExtraItems.length > 0 ? selectedExtraItems.map((extra) => extra.name).join(", ") : "None selected"
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid min-w-0 gap-2">
      <Label className="text-sm font-semibold text-gray-800">{label}</Label>
      {children}
    </div>
  )
}

function CountryOfOriginCombobox({
  value,
  onValueChange,
}: {
  value?: Country
  onValueChange: (country: Country) => void
}) {
  const [open, setOpen] = useState(false)
  const selectedCountry = countryOfOriginOptions.find((country) => country.code === value)
  const SelectedFlag = selectedCountry ? flags[selectedCountry.code] : null

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="h-11 w-full min-w-0 justify-start gap-2 rounded-lg bg-white px-3 font-normal hover:bg-white"
        >
          <span className="flex min-w-0 items-center gap-2">
            {SelectedFlag ? (
              <span className="flex h-[14px] w-[21px] shrink-0 overflow-hidden rounded-[2px] [&>svg]:!h-full [&>svg]:!w-full">
                <SelectedFlag title={selectedCountry?.name ?? ""} />
              </span>
            ) : null}
            <span className="truncate text-sm text-gray-950">{selectedCountry?.name ?? "Select"}</span>
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" collisionPadding={16} className="w-[calc(100vw-2rem)] max-w-sm p-0">
        <Command>
          <CommandInput placeholder="Search country..." />
          <CommandList className="max-h-72">
            <CommandEmpty>No country found.</CommandEmpty>
            <CommandGroup>
              {countryOfOriginOptions.map((country) => {
                const Flag = flags[country.code]

                return (
                  <CommandItem
                    key={country.code}
                    value={`${country.name} ${country.code}`}
                    onSelect={() => {
                      onValueChange(country.code)
                      setOpen(false)
                    }}
                    className="cursor-pointer justify-between px-3 py-2 data-[selected=true]:bg-car-yellow data-[selected=true]:text-white"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="flex h-[14px] w-[21px] shrink-0 overflow-hidden rounded-[2px] [&>svg]:!h-full [&>svg]:!w-full">
                        {Flag ? <Flag title={country.name} /> : null}
                      </span>
                      <span className="truncate">{country.name}</span>
                    </span>
                    {country.code === value ? <Check className="h-4 w-4 text-car-yellow" /> : null}
                  </CommandItem>
                )
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

function FormSection({
  title,
  icon: Icon,
  children,
}: {
  title: string
  icon: LucideIcon
  children: ReactNode
}) {
  return (
    <section className={reservationPanelClass}>
      <div className="flex items-center gap-2 border-b border-car-yellow/10 bg-gradient-to-r from-car-yellow/10 to-transparent px-4 py-3 sm:px-5">
        <Icon className="h-4 w-4 text-car-red" />
        <h2 className="text-base font-bold text-gray-950">{title}</h2>
      </div>
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  )
}

function StepIndicator({ currentStep }: { currentStep: ReservationStep }) {
  return (
    <ol className="mb-5 grid gap-2 rounded-lg border border-car-yellow/15 bg-white p-2 shadow-sm sm:grid-cols-3">
      {reservationSteps.map((item) => {
        const isActive = item.id === currentStep
        const isComplete = item.id < currentStep

        return (
          <li
            key={item.id}
            className={`flex items-center gap-3 rounded-md px-3 py-3 ${
              isActive ? "bg-car-yellow text-white" : "bg-gray-50 text-gray-500"
            }`}
            aria-current={isActive ? "step" : undefined}
          >
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-black ${
                isActive
                  ? "bg-white text-car-yellow"
                  : isComplete
                    ? "bg-car-yellow/10 text-car-yellow"
                    : "bg-white text-gray-500"
              }`}
            >
              {isComplete ? <Check className="h-4 w-4" /> : item.id}
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-black leading-tight">{item.title}</span>
              {item.description ? (
                <span className={`mt-0.5 block text-xs font-medium ${isActive ? "text-white/80" : "text-gray-400"}`}>
                  {item.description}
                </span>
              ) : null}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

export function ReservationPageClient({ car }: ReservationPageClientProps) {
  const [step, setStep] = useState<1 | 2>(1)
  const [pickupDate, setPickupDate] = useState("")
  const [pickupTime, setPickupTime] = useState("")
  const [returnDate, setReturnDate] = useState("")
  const [returnTime, setReturnTime] = useState("")
  const [phone, setPhone] = useState<PhoneNumberValue>()
  const [pickupDateBounds, setPickupDateBounds] = useState({ min: "", max: "", returnMax: "" })
  const [sameReturnLocation, setSameReturnLocation] = useState(true)
  const [pickupLocation, setPickupLocation] = useState<string>(reservationLocationOptions[0])
  const [returnLocation, setReturnLocation] = useState<string>(reservationLocationOptions[0])
  const [coverage, setCoverage] = useState<CoverageOption>("none")
  const [paymentPreference, setPaymentPreference] = useState<PaymentPreference>("full")
  const [paymentNoticeVisible, setPaymentNoticeVisible] = useState(false)
  const [paymentNoticeMessage, setPaymentNoticeMessage] = useState("This will move to the secure payment page.")
  const [selectedExtras, setSelectedExtras] = useState<string[]>([])
  const [couponCodeInput, setCouponCodeInput] = useState("")
  const [appliedCouponCode, setAppliedCouponCode] = useState("")
  const [couponFeedback, setCouponFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null)
  const [quote, setQuote] = useState<ReservationPricingQuote | null>(null)
  const [quoteStatus, setQuoteStatus] = useState<QuoteStatus>("idle")
  const [quoteError, setQuoteError] = useState("")
  const [checkoutSession, setCheckoutSession] = useState<CheckoutSessionResponse["checkoutSession"] | null>(null)
  const [checkoutSessionStatus, setCheckoutSessionStatus] = useState<CheckoutSessionCreateStatus>("idle")
  const paymentRequestInFlightRef = useRef(false)
  const paymentActionRef = useRef<HTMLDivElement>(null)
  const [acceptedTerms, setAcceptedTerms] = useState(false)
  const [customerDetails, setCustomerDetails] = useState<CustomerDetailsState>({
    fullName: "",
    email: "",
    city: "",
    addressLine: "",
    comments: "",
  })
  const [countryOfOrigin, setCountryOfOrigin] = useState<Country>()

  useEffect(() => {
    const now = new Date()
    const today = formatBusinessDateInput(now)
    const defaultPickup = getDefaultPickupDateTime(now)
    const maxReturnDate = addDaysToDateInput(today, MAX_RETURN_DATE_ADVANCE_DAYS)
    const latestPickupWithMinimumRental = addDaysToDateInput(maxReturnDate, -MINIMUM_RENTAL_DAYS)
    const latestPickupWithinBookingWindow = addMonthsToDateInput(today, MAX_ADVANCE_BOOKING_MONTHS)

    setPickupDate(defaultPickup.date)
    setPickupDateBounds({
      min: today,
      max: [latestPickupWithMinimumRental, latestPickupWithinBookingWindow].sort()[0],
      returnMax: maxReturnDate,
    })
    setPickupTime(defaultPickup.time)
    setReturnDate(addDaysToDateInput(defaultPickup.date, MINIMUM_RENTAL_DAYS))
    setReturnTime(defaultPickup.time)
  }, [])

  const rentalDays = useMemo(() => getRentalDays(pickupDate, returnDate), [pickupDate, returnDate])
  const selectedExtraItems = optionalExtras.filter((extra) => selectedExtras.includes(extra.id))
  const quoteDurationLabel = formatDurationLabel(quote?.rentalDays ?? rentalDays)
  const durationLabel = formatDurationLabel(rentalDays)
  const minimumRentalMessage = `You need to book for at least ${MINIMUM_RENTAL_DAYS} days.`
  const isMinimumRentalViolation =
    Boolean(pickupDate && returnDate) && rentalDays < MINIMUM_RENTAL_DAYS
  const quoteIsLoading = quoteStatus === "loading"
  const quoteIsUnavailable = !quote || quoteStatus === "error"
  const checkoutSessionIsLoading = checkoutSessionStatus === "loading"
  const selectedExtraLabel = getSelectedExtraLabel(quote, selectedExtraItems)
  const quoteTotalLabel = quote ? formatCents(quote.grandTotalCents) : quoteIsLoading ? "Calculating" : "Calculated securely"
  const quoteDueNowLabel = quote
    ? formatCents(quote.amountDueNowCents)
    : quoteIsLoading
      ? "Calculating"
      : "Calculated securely"
  const imageAlt = buildCarImageAltText({
    brand: car.brand,
    name: car.name,
    cityName: car.cityName,
  })
  const vehicleDetails = [
    car.specs.type,
    `${car.specs.seatingCapacity} seats`,
    car.specs.mileage,
    car.specs.bluetooth === "Yes" ? "Bluetooth" : null,
  ].filter((detail): detail is string => Boolean(detail))

  useEffect(() => {
    if (sameReturnLocation) {
      setReturnLocation(pickupLocation)
    }
  }, [pickupLocation, sameReturnLocation])

  useEffect(() => {
    if (!paymentNoticeVisible) {
      return
    }

    function handlePointerDown(event: PointerEvent) {
      if (paymentActionRef.current?.contains(event.target as Node)) {
        return
      }

      setPaymentNoticeVisible(false)
    }

    document.addEventListener("pointerdown", handlePointerDown)

    return () => document.removeEventListener("pointerdown", handlePointerDown)
  }, [paymentNoticeVisible])

  useEffect(() => {
    setCheckoutSession(null)
    setCheckoutSessionStatus("idle")
  }, [
    acceptedTerms,
    appliedCouponCode,
    coverage,
    customerDetails,
    paymentPreference,
    phone,
    pickupDate,
    pickupLocation,
    pickupTime,
    returnDate,
    returnLocation,
    returnTime,
    sameReturnLocation,
    selectedExtras,
  ])

  useEffect(() => {
    if (step !== 2 || !pickupDate || !pickupTime || !returnDate || !returnTime || !pickupLocation) {
      return
    }

    const controller = new AbortController()

    async function loadQuote() {
      setQuoteStatus("loading")
      setQuoteError("")
      setQuote(null)

      try {
        const response = await fetch("/api/reservation/quote", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            carId: car.id,
            pickupDate,
            pickupTime,
            returnDate,
            returnTime,
            pickupLocation,
            sameReturnLocation,
            returnLocation: sameReturnLocation ? pickupLocation : returnLocation,
            extras: selectedExtras,
            coverageOption: coverage === "full" ? "EXCESS_REDUCTION" : "STANDARD_EXCESS",
            paymentOption: paymentPreference === "partial" ? "DEPOSIT_25" : "FULL",
            couponCode: appliedCouponCode || undefined,
          }),
          signal: controller.signal,
        })

        const data = (await response.json()) as {
          quote?: ReservationPricingQuote
          error?: string
        }

        if (!response.ok || !data.quote) {
          throw new Error(data.error || "Unable to calculate booking price right now.")
        }

        setQuote(data.quote)
        setQuoteStatus("ready")
        if (data.quote.coupon) {
          setCouponCodeInput(data.quote.coupon.code)
          setCouponFeedback({
            type: "success",
            message: `${data.quote.coupon.code} applied. You save ${formatCents(data.quote.couponDiscountCents)}.`,
          })
        }
      } catch (error) {
        if (controller.signal.aborted) {
          return
        }

        const message = error instanceof Error ? error.message : "Unable to calculate booking price right now."

        if (appliedCouponCode) {
          setCouponFeedback({ type: "error", message })
          setAppliedCouponCode("")
          return
        }

        setQuote(null)
        setQuoteStatus("error")
        setQuoteError(message)
      }
    }

    void loadQuote()

    return () => controller.abort()
  }, [
    car.id,
    appliedCouponCode,
    coverage,
    paymentPreference,
    pickupDate,
    pickupLocation,
    pickupTime,
    returnDate,
    returnLocation,
    returnTime,
    sameReturnLocation,
    selectedExtras,
    step,
  ])

  function toggleExtra(extraId: string, checked: boolean) {
    setSelectedExtras((current) =>
      checked ? [...current, extraId] : current.filter((id) => id !== extraId),
    )
  }

  function handlePickupDateBlur() {
    const nextPickupDate = clampDateInput(pickupDate, pickupDateBounds.min, pickupDateBounds.max)

    setPickupDate(nextPickupDate)
    setReturnDate(addDaysToDateInput(nextPickupDate, MINIMUM_RENTAL_DAYS))
  }

  function handleReturnDateBlur() {
    const minReturnDate = getNextDayDateInput(pickupDate)

    setReturnDate(clampDateInput(returnDate, minReturnDate, pickupDateBounds.returnMax))
  }

  function handlePickupTimeChange(nextPickupTime: string) {
    const previousPickupTime = pickupTime

    setPickupTime(nextPickupTime)
    setReturnTime((currentReturnTime) =>
      !currentReturnTime || currentReturnTime === previousPickupTime ? nextPickupTime : currentReturnTime,
    )
  }

  function handleApplyCoupon() {
    const normalizedCode = couponCodeInput.trim().toUpperCase()

    if (!normalizedCode) {
      setCouponFeedback({ type: "error", message: "Enter a coupon code." })
      return
    }

    setCouponCodeInput(normalizedCode)
    setCouponFeedback(null)
    setAppliedCouponCode(normalizedCode)
  }

  function handleRemoveCoupon() {
    setAppliedCouponCode("")
    setCouponCodeInput("")
    setCouponFeedback(null)
  }

  async function handlePaymentClick() {
    if (paymentRequestInFlightRef.current || checkoutSessionIsLoading) {
      return
    }

    setPaymentNoticeVisible(true)

    if (quoteIsUnavailable) {
      setPaymentNoticeMessage("Secure price must be calculated before payment.")
      return
    }

    paymentRequestInFlightRef.current = true
    setCheckoutSessionStatus("loading")
    setPaymentNoticeMessage("Preparing secure checkout session...")

    try {
      let preparedCheckoutSession = checkoutSession

      if (!preparedCheckoutSession) {
        const response = await fetch("/api/reservation/checkout-session", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            carId: car.id,
            pickupDate,
            pickupTime,
            returnDate,
            returnTime,
            pickupLocation,
            sameReturnLocation,
            returnLocation: sameReturnLocation ? pickupLocation : returnLocation,
            extras: selectedExtras,
            coverageOption: coverage === "full" ? "EXCESS_REDUCTION" : "STANDARD_EXCESS",
            paymentOption: paymentPreference === "partial" ? "DEPOSIT_25" : "FULL",
            couponCode: appliedCouponCode || undefined,
            customerDetails: {
              fullName: customerDetails.fullName,
              email: customerDetails.email,
              phone: phone ?? "",
              countryOfOrigin: countryOfOrigin ?? "",
              city: customerDetails.city,
              addressLine: customerDetails.addressLine,
              comments: customerDetails.comments,
            },
            acceptedTerms,
          }),
        })

        const data = (await response.json()) as Partial<CheckoutSessionResponse> & { error?: string }

        if (!response.ok || !data.checkoutSession || !data.quote) {
          throw new Error(data.error || "Unable to prepare checkout right now.")
        }

        preparedCheckoutSession = data.checkoutSession
        setCheckoutSession(preparedCheckoutSession)
        setQuote(data.quote)
      }

      const paymentResponse = await fetch("/api/reservation/payment-checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          checkoutSessionId: preparedCheckoutSession.id,
        }),
      })
      const paymentData = (await paymentResponse.json()) as Partial<PaymentCheckoutResponse> & { error?: string }

      if (!paymentResponse.ok || !paymentData.checkoutUrl || !paymentData.checkoutSession || !paymentData.payment) {
        if ([404, 409, 410].includes(paymentResponse.status)) {
          setCheckoutSession(null)
        }
        throw new Error(paymentData.error || "Unable to start secure checkout right now.")
      }

      setCheckoutSession(paymentData.checkoutSession)
      setCheckoutSessionStatus("ready")
      setPaymentNoticeMessage("Redirecting to Stripe checkout...")
      window.location.assign(paymentData.checkoutUrl)
    } catch (error) {
      setCheckoutSessionStatus("error")
      setPaymentNoticeMessage(error instanceof Error ? error.message : "Unable to prepare checkout right now.")
    } finally {
      paymentRequestInFlightRef.current = false
    }
  }

  function updateCustomerDetails(field: keyof CustomerDetailsState, value: string) {
    setCustomerDetails((current) => ({
      ...current,
      [field]: value,
    }))
  }

  const coverageSection = (
    <FormSection title="Coverage" icon={ShieldCheck}>
      <div
        className={`relative w-full rounded-lg border p-4 text-left transition-colors sm:p-5 ${
          coverage === "full"
            ? "border-car-yellow bg-car-yellow/5"
            : "border-gray-200 bg-white hover:border-car-yellow/40 hover:bg-car-yellow/[0.03]"
        }`}
      >
        <button
          type="button"
          role="checkbox"
          aria-checked={coverage === "full"}
          aria-label="Add excess reduction"
          className="absolute inset-0 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-car-yellow/30"
          onClick={() => setCoverage((current) => (current === "full" ? "none" : "full"))}
        />
        <div className="pointer-events-none relative z-10 min-w-0">
          <p className="text-base font-black text-gray-950 sm:text-lg">Reduce your damage liability</p>
          <p className="mt-2 max-w-3xl text-sm font-medium leading-6 text-gray-600">
            For an extra A$110 per booking, reduce the maximum amount you may have to pay if the vehicle is damaged
            from your standard excess to just A$1,000.
          </p>
          <Link
            href="/terms-and-conditions"
            target="_blank"
            rel="noopener noreferrer"
            className="pointer-events-auto relative z-20 mt-3 inline-flex text-sm font-semibold text-gray-700 underline underline-offset-4 hover:text-car-red"
          >
            Terms and conditions
          </Link>
          <span className="mt-4 flex items-center gap-3 text-sm font-semibold text-gray-800">
            <span
              aria-hidden="true"
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded border transition-colors ${
                coverage === "full"
                  ? "border-car-yellow bg-car-yellow text-white"
                  : "border-gray-300 bg-white"
              }`}
            >
              {coverage === "full" ? <Check className="h-4 w-4" /> : null}
            </span>
            <span>Add excess reduction</span>
          </span>
        </div>
      </div>
    </FormSection>
  )

  return (
    <div className="max-w-full overflow-x-hidden">
      {step === 1 ? (
        <div className="mb-6 sm:mb-8">
          <Link
            href={car.detailHref}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-car-yellow hover:text-car-red"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to car details
          </Link>
        </div>
      ) : null}

      <StepIndicator currentStep={step} />

      <div className={`${reservationPanelClass} mb-6`}>
        <div className="grid gap-5 p-4 sm:p-5 md:grid-cols-[260px_minmax(0,1fr)] lg:grid-cols-[300px_minmax(0,1fr)]">
          <div className="relative aspect-[16/10] overflow-hidden rounded-lg bg-gray-100 md:aspect-[4/3]">
            <Image
              src={resolveMediaUrl(car.image)}
              alt={imageAlt}
              fill
              className="object-cover"
              sizes="(max-width: 768px) 100vw, 300px"
              priority
            />
          </div>
          <div className="min-w-0 py-1">
            <p className="text-xs font-bold uppercase tracking-wide text-gray-400">{car.category}</p>
            <h2 className="mt-1 text-2xl font-black text-gray-950 sm:text-3xl">{car.name}</h2>
            <div className="mt-3 grid gap-2 sm:flex sm:flex-wrap sm:items-end sm:gap-x-5 sm:gap-y-2">
              <p className="text-sm font-bold text-gray-800">
                {formatCurrency(car.prices.daily.new)}
                <span className="ml-1 font-medium text-gray-500">/ day</span>
              </p>
              <p className="text-sm font-bold text-gray-800">
                {formatCurrency(car.prices.weekly.new)}
                <span className="ml-1 font-medium text-gray-500">/ week</span>
              </p>
              <p className="text-sm font-bold text-gray-800">
                {formatCurrency(car.prices.monthly.new)}
                <span className="ml-1 font-medium text-gray-500">/ month</span>
              </p>
            </div>

            {vehicleDetails.length > 0 ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {vehicleDetails.map((detail) => (
                  <span key={detail} className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-600">
                    {detail}
                  </span>
                ))}
              </div>
            ) : null}

            <div className="mt-5 border-t border-gray-100 pt-4">
              <h3 className="mb-3 text-sm font-bold text-gray-950">Your Rental Includes</h3>
              <div className="grid gap-2 text-sm text-gray-600 sm:grid-cols-2">
                {[
                  "Free modification before confirmation",
                  "Roadside assistance",
                  "Theft protection",
                  "Flexible pickup options",
                ].map((item) => (
                  <div key={item} className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-green-600" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <form className="grid max-w-full gap-6 overflow-x-hidden">
        {step === 1 ? (
          <div className="grid gap-5">
            <FormSection title="Rental Details" icon={CalendarClock}>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Pickup date">
                  <Input
                    type="date"
                    value={pickupDate}
                    min={pickupDateBounds.min}
                    max={pickupDateBounds.max}
                    onChange={(event) => setPickupDate(event.target.value)}
                    onBlur={handlePickupDateBlur}
                    className="h-11 rounded-lg bg-white"
                  />
                </Field>
                <Field label="Pickup time">
                  <Input
                    type="time"
                    step="3600"
                    value={pickupTime}
                    onChange={(event) => handlePickupTimeChange(event.target.value)}
                    className="h-11 rounded-lg bg-white"
                  />
                </Field>
                <Field label="Return date">
                  <Input
                    type="date"
                    value={returnDate}
                    min={getNextDayDateInput(pickupDate)}
                    max={pickupDateBounds.returnMax}
                    onChange={(event) => setReturnDate(event.target.value)}
                    onBlur={handleReturnDateBlur}
                    aria-invalid={isMinimumRentalViolation}
                    className="h-11 rounded-lg bg-white"
                  />
                  {isMinimumRentalViolation ? (
                    <p className="text-sm font-semibold text-red-700" role="alert">
                      {minimumRentalMessage}
                    </p>
                  ) : null}
                </Field>
                <Field label="Return time">
                  <Input
                    type="time"
                    step="3600"
                    value={returnTime}
                    onChange={(event) => setReturnTime(event.target.value)}
                    className="h-11 rounded-lg bg-white"
                  />
                </Field>
                <Field label="Duration">
                  <div className="flex h-11 items-center rounded-lg border border-input bg-gray-50 px-3 text-base font-bold text-gray-950 shadow-xs md:text-sm">
                    {durationLabel}
                  </div>
                </Field>
                <Field label="Pickup location">
                  <Select value={pickupLocation} onValueChange={setPickupLocation}>
                    <SelectTrigger className="h-11 w-full rounded-lg bg-white">
                      <SelectValue placeholder="Select pickup location" />
                    </SelectTrigger>
                    <SelectContent>
                      {reservationLocationOptions.map((location) => (
                        <SelectItem key={location} value={location}>
                          {location}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <div className="flex items-end">
                  <Label className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-lg border border-car-yellow/15 bg-car-yellow/[0.03] px-3 text-sm font-bold text-gray-950">
                    <Checkbox
                      checked={sameReturnLocation}
                      onCheckedChange={(value) => setSameReturnLocation(value === true)}
                      className="data-[state=checked]:border-car-yellow data-[state=checked]:bg-car-yellow"
                    />
                    Same Return Location
                  </Label>
                </div>
                {!sameReturnLocation ? (
                  <Field label="Return location">
                    <Select value={returnLocation} onValueChange={setReturnLocation}>
                      <SelectTrigger className="h-11 w-full rounded-lg bg-white">
                        <SelectValue placeholder="Select return location" />
                      </SelectTrigger>
                      <SelectContent>
                        {reservationLocationOptions.map((location) => (
                          <SelectItem key={location} value={location}>
                            {location}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                ) : null}
              </div>
            </FormSection>

            <FormSection title="Extras" icon={ShieldCheck}>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {optionalExtras.map((extra) => {
                  const checked = selectedExtras.includes(extra.id)
                  const Icon = extra.icon

                  return (
                    <button
                      key={extra.id}
                      type="button"
                      aria-pressed={checked}
                      onClick={() => toggleExtra(extra.id, !checked)}
                      className={`group flex min-h-36 cursor-pointer items-start gap-3 rounded-xl border p-4 text-left transition-colors ${
                        checked
                          ? "border-car-yellow bg-car-yellow/[0.07]"
                          : "border-car-yellow/10 bg-white hover:border-car-yellow/30 hover:bg-car-yellow/[0.03]"
                      }`}
                    >
                      <span
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg transition-colors ${
                          checked
                            ? "bg-car-yellow text-white"
                            : "bg-car-yellow/10 text-car-yellow group-hover:bg-car-yellow group-hover:text-white"
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-start justify-between gap-3">
                          <span className="text-sm font-black leading-5 text-gray-950">{extra.name}</span>
                          <span
                            aria-hidden="true"
                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                              checked ? "border-car-yellow bg-car-yellow text-white" : "border-gray-200 bg-white"
                            }`}
                          >
                            {checked ? <Check className="h-3.5 w-3.5" /> : null}
                          </span>
                        </span>
                        <span className="mt-1 block text-sm font-normal leading-5 text-gray-500">
                          {extra.description}
                        </span>
                        <span className="mt-3 inline-flex rounded-full bg-car-yellow/10 px-2.5 py-1 text-xs font-black text-car-red">
                          {formatCurrency(extra.price)} {formatExtraBilling(extra.billing)}
                        </span>
                      </span>
                    </button>
                  )
                })}
              </div>
            </FormSection>

            {coverageSection}

            <div className="flex justify-end">
              <Button
                type="button"
                className="h-11 rounded-lg bg-car-yellow px-8 text-sm font-bold text-white hover:bg-car-red"
                onClick={() => setStep(2)}
                disabled={isMinimumRentalViolation}
              >
                Next
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid max-w-full gap-6 overflow-x-hidden lg:grid-cols-[minmax(0,1fr)_minmax(320px,390px)] lg:items-start">
            <div className="grid min-w-0 gap-5">
              <FormSection title="Customer Details" icon={UserRound}>
                <div className="grid min-w-0 gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <Field label="Full name">
                      <Input
                        className="h-11 rounded-lg bg-white"
                        placeholder="Your full name"
                        value={customerDetails.fullName}
                        onChange={(event) => updateCustomerDetails("fullName", event.target.value)}
                      />
                    </Field>
                  </div>
                  <Field label="Email">
                    <Input
                      type="email"
                      className="h-11 rounded-lg bg-white"
                      placeholder="you@example.com"
                      value={customerDetails.email}
                      onChange={(event) => updateCustomerDetails("email", event.target.value)}
                    />
                  </Field>
                  <Field label="Phone">
                    <PhoneInput
                      international
                      defaultCountry="AU"
                      countryCallingCodeEditable={false}
                      value={phone}
                      onChange={setPhone}
                      placeholder="Your phone"
                      className="qch-phone-input"
                    />
                  </Field>
                  <Field label="Country of origin">
                    <CountryOfOriginCombobox value={countryOfOrigin} onValueChange={setCountryOfOrigin} />
                  </Field>
                  <Field label="City">
                    <Input
                      className="h-11 rounded-lg bg-white"
                      placeholder="Your city"
                      value={customerDetails.city}
                      onChange={(event) => updateCustomerDetails("city", event.target.value)}
                    />
                  </Field>
                  <div className="sm:col-span-2">
                    <Field label="Address line">
                      <Input
                        className="h-11 rounded-lg bg-white"
                        placeholder="Street address"
                        value={customerDetails.addressLine}
                        onChange={(event) => updateCustomerDetails("addressLine", event.target.value)}
                      />
                    </Field>
                  </div>
                  <div className="sm:col-span-2">
                    <Field label="Comments">
                      <Textarea
                        className="min-h-28 rounded-lg bg-white"
                        placeholder="Special requirements or notes"
                        value={customerDetails.comments}
                        onChange={(event) => updateCustomerDetails("comments", event.target.value)}
                      />
                    </Field>
                  </div>
                </div>
              </FormSection>

              <FormSection title="Coupon code" icon={Tag}>
                <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-start">
                  <div className="min-w-0 flex-1">
                    <Label htmlFor="coupon-code" className="sr-only">
                      Coupon code
                    </Label>
                    <Input
                      id="coupon-code"
                      autoComplete="off"
                      className="h-11 rounded-lg bg-white uppercase"
                      placeholder="Enter coupon code"
                      value={couponCodeInput}
                      onChange={(event) => {
                        setCouponCodeInput(event.target.value.toUpperCase())
                        if (couponFeedback?.type === "error") {
                          setCouponFeedback(null)
                        }
                      }}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          event.preventDefault()
                          handleApplyCoupon()
                        }
                      }}
                      disabled={quoteIsLoading || Boolean(quote?.coupon)}
                    />
                    {couponFeedback ? (
                      <p
                        className={`mt-2 text-sm font-semibold ${
                          couponFeedback.type === "success" ? "text-green-700" : "text-red-700"
                        }`}
                        role={couponFeedback.type === "error" ? "alert" : "status"}
                      >
                        {couponFeedback.message}
                      </p>
                    ) : null}
                  </div>
                  {quote?.coupon ? (
                    <Button
                      type="button"
                      variant="outline"
                      className="h-11 rounded-lg border-gray-200 px-5"
                      onClick={handleRemoveCoupon}
                    >
                      Remove
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      className="h-11 rounded-lg bg-car-yellow px-6 font-bold text-white hover:bg-car-red"
                      onClick={handleApplyCoupon}
                      disabled={quoteIsLoading || !couponCodeInput.trim()}
                    >
                      Apply
                    </Button>
                  )}
                </div>
              </FormSection>

              <FormSection title="Payment Option" icon={CreditCard}>
                <RadioGroup
                  value={paymentPreference}
                  onValueChange={(value) => setPaymentPreference(value as PaymentPreference)}
                  className="gap-4"
                >
                  <Label className="flex cursor-pointer items-start gap-3 rounded-xl border border-gray-200 bg-white p-4 text-sm font-medium text-gray-900">
                    <RadioGroupItem
                      value="full"
                      className="mt-0.5 data-[state=checked]:border-car-yellow data-[state=checked]:text-car-yellow"
                    />
                    <span>
                      <span className="block font-bold">Make full payment</span>
                      <span className="mt-1 block text-gray-500">
                        {quoteTotalLabel} due now
                      </span>
                    </span>
                  </Label>

                  <Label className="flex cursor-pointer items-start gap-3 rounded-xl border border-car-yellow/20 bg-car-yellow/[0.03] p-4 text-sm font-medium text-gray-900">
                    <RadioGroupItem
                      value="partial"
                      className="mt-0.5 data-[state=checked]:border-car-yellow data-[state=checked]:text-car-yellow"
                    />
                    <span>
                      <span className="block font-bold">Make Partial Prepayment 25%</span>
                      <span className="mt-1 block text-gray-500">
                        {quoteDueNowLabel} due now. Pay the remaining amount when you pick up your car.
                      </span>
                    </span>
                  </Label>
                </RadioGroup>

                <div className="mt-5 flex min-w-0 items-start gap-2.5">
                  <Checkbox
                    id="rental-terms-agreement"
                    checked={acceptedTerms}
                    onCheckedChange={(value) => setAcceptedTerms(value === true)}
                    className="mt-1 shrink-0 data-[state=checked]:border-car-yellow data-[state=checked]:bg-car-yellow"
                  />
                  <label
                    htmlFor="rental-terms-agreement"
                    className="min-w-0 cursor-pointer text-sm font-medium leading-6 text-gray-700"
                  >
                    I have read and agree to the Queensland Car Rental{" "}
                    <Link
                      href="/terms-and-conditions"
                      className="font-bold text-car-yellow underline-offset-4 hover:text-car-red hover:underline"
                    >
                      Terms & Conditions
                    </Link>
                    , including the rental excess, damage liability, toll, fuel, cleaning, infringement and late-return
                    conditions.
                  </label>
                </div>
              </FormSection>

              <div className="flex justify-start">
                <Button
                  type="button"
                  className="h-11 rounded-lg bg-car-yellow px-8 text-sm font-bold text-white hover:bg-car-red"
                  onClick={() => setStep(1)}
                >
                  Back
                </Button>
              </div>
            </div>

            <aside className="min-w-0 lg:sticky lg:top-24">
              <div className={`${reservationPanelClass} min-w-0`}>
                <div className="border-b border-car-yellow/10 bg-gradient-to-r from-car-yellow/10 to-transparent px-4 py-3 sm:px-5">
                  <div className="flex items-center gap-2">
                    <CreditCard className="h-4 w-4 text-car-red" />
                    <h3 className="font-bold text-gray-950">Checkout</h3>
                  </div>
                </div>

                <div className="p-4 sm:p-5">
                  <dl className="grid gap-3 text-sm">
                    <SummaryRow label="Selected car" value={car.name} />
                    <SummaryRow label="Duration" value={quoteDurationLabel} />
                    <SummaryRow label="Pickup date" value={pickupDate || "Not selected"} />
                    <SummaryRow label="Pickup time" value={pickupTime || "Not selected"} />
                    <SummaryRow label="Return date" value={returnDate || "Not selected"} />
                    <SummaryRow label="Return time" value={returnTime || "Not selected"} />
                    <SummaryRow
                      label="Rental rate"
                      value={quote ? formatRentalRateLabel(quote) : "Calculating"}
                    />
                    <SummaryRow
                      label="Rental subtotal"
                      value={quote ? formatCents(quote.rentalSubtotalCents) : "Calculating"}
                    />
                    {quote?.coupon ? (
                      <SummaryRow
                        label={`Coupon (${quote.coupon.code})`}
                        value={`-${formatCents(quote.couponDiscountCents)}`}
                      />
                    ) : null}
                    <SummaryRow label="Optional extras" value={selectedExtraLabel} />
                    <SummaryRow
                      label="Extras estimate"
                      value={quote ? formatCents(quote.extrasTotalCents) : "Calculating"}
                    />
                    <SummaryRow
                      label="Coverage"
                      value={
                        quote
                          ? `${quote.coverage.label}${
                              quote.coverageTotalCents > 0 ? ` (${formatCents(quote.coverageTotalCents)})` : ""
                            }`
                          :
                        (coverage === "full" ? "Excess reduced to AUD $1,000" : "Standard AUD $5,000 excess")
                      }
                    />
                    <SummaryRow label="Delivery / pickup" value="To be confirmed" />
                    <SummaryRow
                      label="Payment option"
                      value={paymentPreference === "partial" ? "Partial prepayment 25%" : "Full payment"}
                    />
                  </dl>

                  {quoteIsLoading ? (
                    <div className="mt-4 rounded-lg bg-gray-50 px-3 py-2 text-sm font-semibold text-gray-600">
                      Calculating secure price...
                    </div>
                  ) : null}

                  {quoteStatus === "error" ? (
                    <div className="mt-4 rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">
                      {quoteError}
                    </div>
                  ) : null}

                  <div className="mt-4 border-t border-gray-200 pt-4">
                    <dl className="grid gap-2 text-sm">
                      <SummaryRow
                        label="Subtotal"
                        value={quote ? formatCents(quote.subtotalExGstCents) : "--"}
                      />
                      <SummaryRow
                        label={quote ? `GST (${quote.gstRatePercent}%)` : "GST (10%)"}
                        value={quote ? formatCents(quote.gstCents) : "--"}
                      />
                    </dl>
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-base font-bold text-gray-950">Total incl. GST</span>
                      <span className="text-xl font-black text-car-yellow">
                        {quote ? formatCents(quote.totalIncGstCents) : "--"}
                      </span>
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-4">
                      <span className="text-base font-bold text-gray-950">
                        {paymentPreference === "partial" ? "Due now (25%)" : "Due now"}
                      </span>
                      <span className="text-xl font-black text-car-yellow">
                        {quote ? formatCents(quote.amountDueNowCents) : "--"}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-4 text-sm">
                      <span className="font-semibold text-gray-600">Remaining</span>
                      <span className="font-black text-gray-950">
                        {quote ? formatCents(quote.remainingBalanceCents) : "--"}
                      </span>
                    </div>
                  </div>

                  <div ref={paymentActionRef} className="relative mt-5">
                    {paymentNoticeVisible ? (
                      <div className="absolute bottom-[calc(100%+0.5rem)] left-1/2 w-max max-w-[calc(100%_-_1rem)] -translate-x-1/2 rounded-lg bg-gray-950 px-3 py-2 text-center text-xs font-semibold text-white shadow-lg">
                        {paymentNoticeMessage}
                      </div>
                    ) : null}
                    <Button
                      type="button"
                      className="h-12 w-full rounded-lg bg-car-yellow text-base font-bold text-white hover:bg-car-red"
                      onClick={handlePaymentClick}
                      disabled={checkoutSessionIsLoading}
                    >
                      {checkoutSessionIsLoading ? "Preparing..." : "Pay"}
                    </Button>
                  </div>

                  <div className="mt-4 flex items-center justify-center gap-2 bg-white px-3 py-2 text-xs font-semibold text-gray-600">
                    <CreditCard className="h-4 w-4" aria-hidden="true" />
                    <span>Secure card payment</span>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        )}
      </form>
    </div>
  )
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 items-start justify-between gap-4">
      <dt className="shrink-0 text-gray-500">{label}</dt>
      <dd className="min-w-0 max-w-[58%] break-words text-right font-semibold text-gray-950">{value}</dd>
    </div>
  )
}

function formatRentalRateLabel(quote: ReservationPricingQuote) {
  if (quote.rateType === "MONTHLY") {
    return `${formatCents(quote.baseRateCents)} / 30 days`
  }

  if (quote.rateType === "WEEKLY") {
    return `${formatCents(quote.baseRateCents)} / 7 days`
  }

  return `${formatCents(quote.baseRateCents)} / day`
}
