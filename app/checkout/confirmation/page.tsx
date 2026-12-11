import type { Metadata } from "next"
import Link from "next/link"
import { connection } from "next/server"
import { notFound } from "next/navigation"
import { cookies } from "next/headers"
import { AlertCircle, CheckCircle2, Clock, CreditCard } from "lucide-react"
import { Footer } from "@/components/footer"
import { Header } from "@/components/header"
import { Button } from "@/components/ui/button"
import { ApiError } from "@/lib/api"
import { getCheckoutAccessCookieName } from "@/lib/checkout-access"
import { getCheckoutConfirmation } from "@/lib/services/checkout-confirmation"

export const metadata: Metadata = {
  title: "Checkout Confirmation | QLD Car Rental",
  description: "Review your Queensland Car Rental checkout confirmation.",
}
export const dynamic = "force-dynamic"
export const revalidate = 0

interface CheckoutConfirmationPageProps {
  searchParams: Promise<{
    sessionId?: string | string[]
    accessToken?: string | string[]
    orderId?: string | string[]
  }>
}

const wholeCurrencyFormatter = new Intl.NumberFormat("en-AU", { maximumFractionDigits: 0 })
const decimalCurrencyFormatter = new Intl.NumberFormat("en-AU", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export default async function CheckoutConfirmationPage({ searchParams }: CheckoutConfirmationPageProps) {
  await connection()

  let confirmation: Awaited<ReturnType<typeof getCheckoutConfirmation>>

  try {
    const params = await searchParams
    const sessionId = Array.isArray(params.sessionId) ? params.sessionId[0] : params.sessionId
    const cookieAccessToken = sessionId
      ? (await cookies()).get(getCheckoutAccessCookieName(sessionId))?.value
      : undefined

    confirmation = await getCheckoutConfirmation({
      ...params,
      accessToken: params.accessToken ?? cookieAccessToken,
    })
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      notFound()
    }

    throw error
  }

  const isPaid = confirmation.status === "PAID"

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <main className="container mx-auto px-4 py-8 sm:py-12">
        <section className="mx-auto max-w-4xl overflow-hidden rounded-lg border border-car-yellow/15 bg-white shadow-sm">
          <div className="border-b border-car-yellow/10 bg-gradient-to-r from-car-yellow/10 to-transparent px-5 py-5 sm:px-7">
            <div className="flex items-center gap-3">
              <span className={`flex h-11 w-11 items-center justify-center rounded-full ${isPaid ? "bg-green-600" : "bg-car-yellow"} text-white`}>
                {isPaid ? <CheckCircle2 className="h-5 w-5" /> : getPendingStatusIcon(confirmation.status)}
              </span>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
                  {isPaid ? "Payment confirmed" : "Payment verification"}
                </p>
                <h1 className="mt-1 text-2xl font-black text-gray-950 sm:text-3xl">
                  {isPaid ? `Order ${confirmation.confirmationNumber}` : getPendingStatusHeading(confirmation.status)}
                </h1>
              </div>
            </div>
          </div>

          {isPaid ? <PaidConfirmation confirmation={confirmation} /> : <PaymentVerification confirmation={confirmation} />}
        </section>
      </main>
      <Footer />
    </div>
  )
}

function PaidConfirmation({ confirmation }: { confirmation: Awaited<ReturnType<typeof getCheckoutConfirmation>> }) {
  const providerName = getPaymentProviderName(confirmation.paymentProvider)

  return (
    <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0">
        <p className="text-sm leading-6 text-gray-600">
          Your payment has been confirmed by {providerName}. Queensland Car Rental will use these details to finalise the rental
          handover.
        </p>

        <dl className="mt-6 grid gap-3 text-sm sm:grid-cols-2">
          <DetailRow label={`${providerName} order`} value={confirmation.paymentReference} />
          <DetailRow label="Selected car" value={confirmation.carName} />
          <DetailRow label="Pickup" value={`${confirmation.pickupDate} at ${confirmation.pickupTime}`} />
          <DetailRow label="Return" value={`${confirmation.returnDate} at ${confirmation.returnTime}`} />
          <DetailRow label="Pickup location" value={confirmation.pickupLocation} />
          <DetailRow label="Return location" value={confirmation.returnLocation ?? "To be confirmed"} />
          <DetailRow
            label="Duration"
            value={`${confirmation.rentalDays} ${confirmation.rentalDays === 1 ? "day" : "days"}`}
          />
          <DetailRow
            label="Payment option"
            value={
              confirmation.paymentOption === "DEPOSIT_25"
                ? "Partial prepayment 25%"
                : confirmation.paymentOption === "DEPOSIT_15"
                  ? "Partial prepayment 15%"
                  : "Full payment"
            }
          />
        </dl>

      </div>

      <aside className="rounded-lg border border-car-yellow/15 bg-gray-50 p-4">
        <div className="flex items-center gap-2">
          <CreditCard className="h-4 w-4 text-car-red" />
          <h2 className="font-bold text-gray-950">Payment Summary</h2>
        </div>

        <dl className="mt-5 grid gap-3 text-sm">
          {confirmation.couponCode ? (
            <SummaryRow
              label={`Coupon (${confirmation.couponCode})`}
              value={`-${formatCents(confirmation.couponDiscountCents)}`}
            />
          ) : null}
          <SummaryRow label="Subtotal" value={formatCents(confirmation.subtotalExGstCents)} />
          <SummaryRow label={`GST (${confirmation.gstRatePercent}%)`} value={formatCents(confirmation.gstCents)} />
          <SummaryRow label="Total incl. GST" value={formatCents(confirmation.totalIncGstCents)} />
          <SummaryRow label="Paid now" value={formatCents(confirmation.amountDueNowCents)} />
          <SummaryRow label="Remaining" value={formatCents(confirmation.remainingBalanceCents)} />
          <SummaryRow label="Status" value={formatStatus(confirmation.status)} />
        </dl>

        <Button variant="outline" className="mt-6 w-full rounded-lg border-car-yellow text-car-yellow hover:text-car-red" asChild>
          <Link href="/car-rentals">Back to Fleet</Link>
        </Button>
      </aside>
    </div>
  )
}

function PaymentVerification({ confirmation }: { confirmation: Awaited<ReturnType<typeof getCheckoutConfirmation>> }) {
  return (
    <div className="p-5 sm:p-7">
      <p className="max-w-2xl text-sm leading-6 text-gray-600">
        {getPendingStatusMessage(confirmation.status, confirmation.paymentProvider)}
      </p>

      <div className="mt-6 flex flex-wrap gap-3">
        <Button className="rounded-lg bg-car-yellow font-bold text-white hover:bg-car-red" asChild>
          <Link
            href={`/checkout/confirmation?${new URLSearchParams({
              sessionId: confirmation.sessionId,
              accessToken: confirmation.accessToken,
            }).toString()}`}
          >
            Check Payment Status
          </Link>
        </Button>
        <Button variant="outline" className="rounded-lg border-car-yellow text-car-yellow hover:text-car-red" asChild>
          <Link href="/car-rentals">Back to Fleet</Link>
        </Button>
      </div>
    </div>
  )
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-lg bg-gray-50 px-3 py-2">
      <dt className="text-xs font-bold uppercase tracking-wide text-gray-500">{label}</dt>
      <dd className="mt-1 break-words font-semibold text-gray-950">{value}</dd>
    </div>
  )
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <dt className="text-gray-500">{label}</dt>
      <dd className="text-right font-black text-gray-950">{value}</dd>
    </div>
  )
}

function formatCents(value: number) {
  const dollars = value / 100
  const formatter = Number.isInteger(dollars) ? wholeCurrencyFormatter : decimalCurrencyFormatter

  return `AUD ${formatter.format(dollars)}`
}

function formatStatus(status: string) {
  if (status === "PAID") {
    return "Confirmed"
  }

  if (status === "PAYMENT_STARTED") {
    return "Pending"
  }

  return status.toLowerCase().replace(/_/g, " ")
}

function getPendingStatusIcon(status: string) {
  if (status === "CANCELLED" || status === "EXPIRED") {
    return <AlertCircle className="h-5 w-5" />
  }

  return <Clock className="h-5 w-5" />
}

function getPendingStatusHeading(status: string) {
  if (status === "CANCELLED") {
    return "Payment was not completed"
  }

  if (status === "EXPIRED") {
    return "Checkout session expired"
  }

  return "Confirming payment..."
}

function getPendingStatusMessage(status: string, provider: "STRIPE" | null) {
  const providerName = getPaymentProviderName(provider)

  if (status === "CANCELLED") {
    return `${providerName} did not confirm this payment. No final booking confirmation has been generated for this checkout.`
  }

  if (status === "EXPIRED") {
    return "This checkout session expired before payment was confirmed. No final booking confirmation has been generated."
  }

  return `${providerName} redirected you back to Queensland Car Rental, but the payment has not been confirmed yet. The final confirmation and order details will appear only after ${providerName} confirms the payment.`
}

function getPaymentProviderName(provider: "STRIPE" | null) {
  if (provider === "STRIPE") {
    return "Stripe"
  }

  return "Payment provider"
}
