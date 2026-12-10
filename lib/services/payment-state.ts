import { createHash } from "node:crypto"
import { PaymentProvider, Prisma } from "@prisma/client"
import { ApiError } from "../api"
import { prisma } from "../prisma"
import { finalizeCouponRedemption, releaseExpiredCouponReservations } from "./coupons"
import { DEPOSIT_RATE_PERCENT, GST_RATE_PERCENT } from "./pricing"

export type CheckoutPaymentState = "PENDING" | "PAYMENT_STARTED" | "PAID" | "EXPIRED" | "CANCELLED"
export type PaymentOutcome = "PAID" | "CANCELLED" | "FAILED" | "PENDING"

export interface PaymentExpectation {
  amountDueNowCents: number
  currency: string
}

export interface ReceivedPaymentAmount {
  amountCents: number
  currency: string
}

export interface PaidReservationIdentity extends PaymentExpectation {
  carId?: string
  pickupDate?: string
  pickupTime?: string
  returnDate?: string
  returnTime?: string
  customerEmail?: string
}

export interface TrustedCheckoutPricingSnapshot extends PaymentExpectation {
  rentalDays: number
  dailyRateCents: number
  baseRentalSubtotalCents: number
  discountedBaseRentalSubtotalCents: number
  couponId: string | null
  couponDiscountCents: number
  extrasTotalCents: number
  coverageTotalCents: number
  subtotalExGstCents: number
  gstRatePercent: number
  gstCents: number
  totalIncGstCents: number
  grandTotalCents: number
  remainingBalanceCents: number
  paymentOption: "FULL" | "DEPOSIT_15" | "DEPOSIT_25"
}

export function assertCheckoutPaymentAmount(input: PaymentExpectation, expectedCurrency = "AUD") {
  if (input.currency !== expectedCurrency || !Number.isSafeInteger(input.amountDueNowCents) || input.amountDueNowCents < 1) {
    throw new ApiError("Checkout session has an invalid payment amount.", 409)
  }
}

export function paymentAmountMatches(expected: PaymentExpectation, received: ReceivedPaymentAmount) {
  return expected.amountDueNowCents === received.amountCents && expected.currency === received.currency
}

export function assertCheckoutPricingConsistency(snapshot: TrustedCheckoutPricingSnapshot) {
  assertCheckoutPaymentAmount(snapshot)

  const integerValues = [
    snapshot.rentalDays,
    snapshot.dailyRateCents,
    snapshot.baseRentalSubtotalCents,
    snapshot.discountedBaseRentalSubtotalCents,
    snapshot.couponDiscountCents,
    snapshot.extrasTotalCents,
    snapshot.coverageTotalCents,
    snapshot.subtotalExGstCents,
    snapshot.gstRatePercent,
    snapshot.gstCents,
    snapshot.totalIncGstCents,
    snapshot.grandTotalCents,
    snapshot.remainingBalanceCents,
  ]

  if (
    integerValues.some((value) => !Number.isSafeInteger(value) || value < 0) ||
    snapshot.rentalDays < 1 ||
    snapshot.dailyRateCents < 1 ||
    snapshot.baseRentalSubtotalCents < 1 ||
    snapshot.gstRatePercent !== GST_RATE_PERCENT ||
    snapshot.couponDiscountCents > snapshot.baseRentalSubtotalCents ||
    (!snapshot.couponId && snapshot.couponDiscountCents !== 0) ||
    snapshot.discountedBaseRentalSubtotalCents !==
      snapshot.baseRentalSubtotalCents - snapshot.couponDiscountCents ||
    snapshot.subtotalExGstCents !==
      snapshot.discountedBaseRentalSubtotalCents +
        snapshot.extrasTotalCents +
        snapshot.coverageTotalCents ||
    snapshot.gstCents !== Math.round((snapshot.subtotalExGstCents * GST_RATE_PERCENT) / 100) ||
    snapshot.totalIncGstCents !== snapshot.subtotalExGstCents + snapshot.gstCents ||
    snapshot.grandTotalCents !== snapshot.totalIncGstCents
  ) {
    throw new ApiError("Checkout session pricing is invalid.", 409)
  }

  const expectedAmountDueNowCents =
    snapshot.paymentOption === "FULL"
      ? snapshot.grandTotalCents
      : Math.round(
          (snapshot.grandTotalCents *
            (snapshot.paymentOption === "DEPOSIT_15" ? 15 : DEPOSIT_RATE_PERCENT)) /
            100,
        )

  if (
    snapshot.amountDueNowCents !== expectedAmountDueNowCents ||
    snapshot.remainingBalanceCents !== snapshot.grandTotalCents - snapshot.amountDueNowCents
  ) {
    throw new ApiError("Checkout session pricing is invalid.", 409)
  }
}

export function getNextCheckoutPaymentState(
  currentState: CheckoutPaymentState,
  outcome: PaymentOutcome,
): CheckoutPaymentState {
  if (currentState === "PAID") {
    return "PAID"
  }

  if (outcome === "PAID") {
    return "PAID"
  }

  if (outcome === "CANCELLED") {
    return "CANCELLED"
  }

  return currentState
}

export function shouldDispatchConfirmationEmail(outcome: PaymentOutcome) {
  return outcome === "PAID"
}

export function buildPaidReservationKey(input: PaidReservationIdentity) {
  const rawKey = [
    input.carId ?? "",
    input.pickupDate ?? "",
    input.pickupTime ?? "",
    input.returnDate ?? "",
    input.returnTime ?? "",
    input.amountDueNowCents,
    input.customerEmail?.trim().toLowerCase() ?? "",
  ].join("|")

  return createHash("sha256").update(rawKey).digest("hex")
}

export async function expireCheckoutPaymentSession(id: string, now = new Date()) {
  await releaseExpiredCouponReservations(now)

  await prisma.checkoutSession.updateMany({
    where: {
      id,
      status: { in: ["PENDING", "PAYMENT_STARTED"] },
    },
    data: { status: "EXPIRED" },
  })
}

export async function finalizeCouponForPaymentOutcome(
  tx: Prisma.TransactionClient,
  input: {
    checkoutSessionId: string
    outcome: PaymentOutcome
    at: Date
  },
) {
  if (input.outcome === "PAID") {
    await finalizeCouponRedemption(tx, {
      checkoutSessionId: input.checkoutSessionId,
      outcome: "REDEEM",
      at: input.at,
    })
    return
  }

  if (input.outcome === "CANCELLED") {
    await finalizeCouponRedemption(tx, {
      checkoutSessionId: input.checkoutSessionId,
      outcome: "RELEASE",
      at: input.at,
    })
  }
}

export function mapProviderEnvironment(provider: PaymentProvider, environment: string) {
  if (provider !== PaymentProvider.STRIPE) {
    throw new Error("Unsupported payment provider.")
  }

  return environment === "live" ? ("LIVE" as const) : ("TEST" as const)
}
