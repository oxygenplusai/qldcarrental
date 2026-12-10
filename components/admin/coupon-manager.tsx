"use client"

import { useMemo, useState, useTransition } from "react"
import { Plus, Trash2 } from "lucide-react"
import { useRouter } from "next/navigation"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { AdminCouponData, CouponAdminCarData } from "@/lib/types"

interface CouponManagerProps {
  coupons: AdminCouponData[]
  cars: CouponAdminCarData[]
}

type DiscountType = "PERCENTAGE" | "FIXED_AMOUNT"

export function CouponManager({ coupons, cars }: CouponManagerProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [code, setCode] = useState("")
  const [discountType, setDiscountType] = useState<DiscountType>("PERCENTAGE")
  const [discountValue, setDiscountValue] = useState("")
  const [usageLimit, setUsageLimit] = useState("")
  const [minimumRentalDays, setMinimumRentalDays] = useState("")
  const [startsOn, setStartsOn] = useState("")
  const [expiresOn, setExpiresOn] = useState("")
  const [isActive, setIsActive] = useState(true)
  const [excludedCarIds, setExcludedCarIds] = useState<string[]>([])
  const [carSearch, setCarSearch] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  const filteredCars = useMemo(() => {
    const query = carSearch.trim().toLowerCase()

    if (!query) {
      return cars
    }

    return cars.filter((car) => `${car.brand} ${car.name}`.toLowerCase().includes(query))
  }, [carSearch, cars])

  function submitCoupon() {
    setError(null)
    setMessage(null)

    startTransition(async () => {
      const response = await fetch("/api/admin/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          discountType,
          discountValue: Number(discountValue),
          usageLimit: optionalNumber(usageLimit),
          minimumRentalDays: optionalNumber(minimumRentalDays),
          startsOn: startsOn || null,
          expiresOn: expiresOn || null,
          isActive,
          excludedCarIds,
        }),
      })
      const data = (await response.json().catch(() => null)) as { error?: string } | null

      if (!response.ok) {
        setError(data?.error || "Unable to create coupon.")
        return
      }

      resetForm()
      setMessage("Coupon created.")
      router.refresh()
    })
  }

  function updateStatus(couponId: string, nextActive: boolean) {
    setError(null)
    setMessage(null)

    startTransition(async () => {
      const response = await fetch(`/api/admin/coupons/${couponId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: nextActive }),
      })
      const data = (await response.json().catch(() => null)) as { error?: string } | null

      if (!response.ok) {
        setError(data?.error || "Unable to update coupon.")
        return
      }

      setMessage(nextActive ? "Coupon activated." : "Coupon paused.")
      router.refresh()
    })
  }

  function removeCoupon(couponId: string) {
    setError(null)
    setMessage(null)

    startTransition(async () => {
      const response = await fetch(`/api/admin/coupons/${couponId}`, {
        method: "DELETE",
      })
      const data = (await response.json().catch(() => null)) as
        | { error?: string; archived?: boolean }
        | null

      if (!response.ok) {
        setError(data?.error || "Unable to delete coupon.")
        return
      }

      setMessage(data?.archived ? "Coupon archived because it has usage history." : "Unused coupon deleted.")
      router.refresh()
    })
  }

  function toggleCar(carId: string, excluded: boolean) {
    setExcludedCarIds((current) =>
      excluded ? [...current, carId] : current.filter((currentId) => currentId !== carId),
    )
  }

  function resetForm() {
    setCode("")
    setDiscountType("PERCENTAGE")
    setDiscountValue("")
    setUsageLimit("")
    setMinimumRentalDays("")
    setStartsOn("")
    setExpiresOn("")
    setIsActive(true)
    setExcludedCarIds([])
    setCarSearch("")
  }

  return (
    <div className="flex flex-col gap-8">
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Coupon update failed</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
      {message ? (
        <Alert>
          <AlertTitle>Coupon updated</AlertTitle>
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      ) : null}

      <section className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Create coupon</h3>
          <p className="mt-1 text-sm text-gray-500">
            Discounts apply to the vehicle rental before GST. Extras and excess reduction remain full price.
          </p>
        </div>

        <FieldGroup className="mt-6 gap-5">
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            <Field>
              <FieldLabel htmlFor="coupon-code">Coupon code</FieldLabel>
              <Input
                id="coupon-code"
                value={code}
                onChange={(event) => setCode(event.target.value.toUpperCase())}
                placeholder="REGULAR20"
                maxLength={32}
                autoComplete="off"
              />
              <FieldDescription>Letters, numbers, hyphens, and underscores.</FieldDescription>
            </Field>

            <Field>
              <FieldLabel htmlFor="coupon-discount-type">Discount type</FieldLabel>
              <Select value={discountType} onValueChange={(value) => setDiscountType(value as DiscountType)}>
                <SelectTrigger id="coupon-discount-type" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="PERCENTAGE">Percentage</SelectItem>
                    <SelectItem value="FIXED_AMOUNT">Fixed AUD amount</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>

            <Field>
              <FieldLabel htmlFor="coupon-discount-value">
                {discountType === "PERCENTAGE" ? "Discount percentage" : "Discount amount (AUD)"}
              </FieldLabel>
              <Input
                id="coupon-discount-value"
                type="number"
                min="0.01"
                max={discountType === "PERCENTAGE" ? "100" : "100000"}
                step="0.01"
                value={discountValue}
                onChange={(event) => setDiscountValue(event.target.value)}
                placeholder={discountType === "PERCENTAGE" ? "20" : "50.00"}
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="coupon-usage-limit">Usage limit</FieldLabel>
              <Input
                id="coupon-usage-limit"
                type="number"
                min="1"
                step="1"
                value={usageLimit}
                onChange={(event) => setUsageLimit(event.target.value)}
                placeholder="Unlimited"
              />
              <FieldDescription>Leave blank for unlimited confirmed payments.</FieldDescription>
            </Field>

            <Field>
              <FieldLabel htmlFor="coupon-minimum-days">Minimum rental days</FieldLabel>
              <Input
                id="coupon-minimum-days"
                type="number"
                min="3"
                max="182"
                step="1"
                value={minimumRentalDays}
                onChange={(event) => setMinimumRentalDays(event.target.value)}
                placeholder="No additional minimum"
              />
              <FieldDescription>For example, enter 30 for long-rental offers.</FieldDescription>
            </Field>

            <Field orientation="horizontal" className="self-end rounded-md border px-4 py-3">
              <FieldLabel htmlFor="coupon-active" className="flex-1">
                Active immediately
              </FieldLabel>
              <Switch id="coupon-active" checked={isActive} onCheckedChange={setIsActive} />
            </Field>

            <Field>
              <FieldLabel htmlFor="coupon-start-date">Start date</FieldLabel>
              <Input
                id="coupon-start-date"
                type="date"
                value={startsOn}
                onChange={(event) => setStartsOn(event.target.value)}
              />
              <FieldDescription>Optional. Uses the Queensland business date.</FieldDescription>
            </Field>

            <Field>
              <FieldLabel htmlFor="coupon-expiry-date">Expiry date</FieldLabel>
              <Input
                id="coupon-expiry-date"
                type="date"
                min={startsOn || undefined}
                value={expiresOn}
                onChange={(event) => setExpiresOn(event.target.value)}
              />
              <FieldDescription>Valid through the selected date.</FieldDescription>
            </Field>
          </div>

          <FieldSet>
            <FieldLegend>Excluded cars</FieldLegend>
            <FieldDescription>
              The coupon applies to every car by default. Check only the cars that should not accept it.
            </FieldDescription>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Input
                value={carSearch}
                onChange={(event) => setCarSearch(event.target.value)}
                placeholder="Search cars"
                aria-label="Search coupon cars"
                className="sm:max-w-sm"
              />
              <div className="flex gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setExcludedCarIds(cars.map((car) => car.id))}>
                  Exclude all
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={() => setExcludedCarIds([])}>
                  Clear
                </Button>
              </div>
            </div>
            <div className="grid max-h-64 gap-2 overflow-y-auto rounded-md border p-3 sm:grid-cols-2 xl:grid-cols-3">
              {filteredCars.map((car) => {
                const checkboxId = `coupon-car-${car.id}`
                return (
                  <Field key={car.id} orientation="horizontal" className="rounded-md px-2 py-1.5 hover:bg-gray-50">
                    <Checkbox
                      id={checkboxId}
                      checked={excludedCarIds.includes(car.id)}
                      onCheckedChange={(value) => toggleCar(car.id, value === true)}
                    />
                    <FieldLabel htmlFor={checkboxId} className="min-w-0 flex-1 cursor-pointer">
                      <span className="truncate">{car.brand} {car.name}</span>
                      {!car.isListed ? <Badge variant="secondary">Unlisted</Badge> : null}
                    </FieldLabel>
                  </Field>
                )
              })}
              {filteredCars.length === 0 ? (
                <p className="text-sm text-gray-500">No cars match this search.</p>
              ) : null}
            </div>
          </FieldSet>

          <div>
            <Button
              type="button"
              onClick={submitCoupon}
              disabled={isPending || !code.trim() || !discountValue}
              className="bg-car-yellow text-white hover:bg-car-red"
            >
              <Plus data-icon="inline-start" />
              {isPending ? "Saving..." : "Create coupon"}
            </Button>
          </div>
        </FieldGroup>
      </section>

      <section className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-200 px-5 py-4">
          <h3 className="text-lg font-semibold text-gray-900">Existing coupons</h3>
          <p className="mt-1 text-sm text-gray-500">Usage is consumed only after an authenticated payment confirmation.</p>
        </div>

        <div className="overflow-x-auto">
        <Table className="min-w-[920px]">
          <TableHeader>
            <TableRow>
              <TableHead>Code</TableHead>
              <TableHead>Discount</TableHead>
              <TableHead>Validity</TableHead>
              <TableHead>Usage</TableHead>
              <TableHead>Cars</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {coupons.map((coupon) => {
              const status = getCouponStatus(coupon)
              return (
                <TableRow key={coupon.id}>
                  <TableCell className="font-mono font-semibold">{coupon.code}</TableCell>
                  <TableCell>{formatDiscount(coupon)}</TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-0.5 text-xs">
                      <span>{coupon.startsOn ? `From ${coupon.startsOn}` : "Starts immediately"}</span>
                      <span>{coupon.expiresOn ? `Through ${coupon.expiresOn}` : "No expiry"}</span>
                      {coupon.minimumRentalDays ? <span>{coupon.minimumRentalDays}+ rental days</span> : null}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-0.5 text-xs">
                      <span>{coupon.redeemedUses} redeemed</span>
                      <span>{coupon.reservedUses} reserved</span>
                      <span>{coupon.usageLimit === null ? "Unlimited" : `${coupon.remainingUses ?? 0} available`}</span>
                    </div>
                  </TableCell>
                  <TableCell>{coupon.excludedCarIds.length === 0 ? "All cars" : `${coupon.excludedCarIds.length} excluded`}</TableCell>
                  <TableCell>
                    <Badge variant={status.variant}>{status.label}</Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-3">
                      <Switch
                        aria-label={`${coupon.isActive ? "Pause" : "Activate"} ${coupon.code}`}
                        checked={coupon.isActive && !coupon.archivedAt}
                        disabled={isPending || Boolean(coupon.archivedAt)}
                        onCheckedChange={(value) => updateStatus(coupon.id, value)}
                      />
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button type="button" variant="outline" size="sm" disabled={isPending}>
                            <Trash2 data-icon="inline-start" />
                            Delete
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete {coupon.code}?</AlertDialogTitle>
                            <AlertDialogDescription>
                              Unused coupons are deleted permanently. Coupons with checkout history are archived so payment records remain auditable.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => removeCoupon(coupon.id)}>Delete coupon</AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </TableCell>
                </TableRow>
              )
            })}
            {coupons.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-10 text-center text-gray-500">
                  No coupons have been created.
                </TableCell>
              </TableRow>
            ) : null}
          </TableBody>
        </Table>
        </div>
      </section>
    </div>
  )
}

function optionalNumber(value: string) {
  return value.trim() ? Number(value) : null
}

function formatDiscount(coupon: AdminCouponData) {
  if (coupon.discountType === "PERCENTAGE") {
    return `${((coupon.percentageOffBasisPoints ?? 0) / 100).toLocaleString("en-AU", { maximumFractionDigits: 2 })}%`
  }

  return new Intl.NumberFormat("en-AU", {
    style: "currency",
    currency: "AUD",
  }).format((coupon.fixedAmountCents ?? 0) / 100)
}

function getCouponStatus(coupon: AdminCouponData): {
  label: string
  variant: "default" | "secondary" | "destructive" | "outline"
} {
  if (coupon.archivedAt) {
    return { label: "Archived", variant: "secondary" }
  }

  if (!coupon.isActive) {
    return { label: "Paused", variant: "secondary" }
  }

  if (coupon.remainingUses === 0) {
    return { label: "Depleted", variant: "destructive" }
  }

  const today = formatQueenslandDate(new Date())

  if (coupon.startsOn && coupon.startsOn > today) {
    return { label: "Scheduled", variant: "outline" }
  }

  if (coupon.expiresOn && coupon.expiresOn < today) {
    return { label: "Expired", variant: "secondary" }
  }

  return { label: "Active", variant: "default" }
}

function formatQueenslandDate(date: Date) {
  const parts = new Intl.DateTimeFormat("en-AU", {
    timeZone: "Australia/Brisbane",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date)
  const year = parts.find((part) => part.type === "year")?.value
  const month = parts.find((part) => part.type === "month")?.value
  const day = parts.find((part) => part.type === "day")?.value

  return `${year}-${month}-${day}`
}

