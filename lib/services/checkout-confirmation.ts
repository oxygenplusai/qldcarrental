import { PaymentProvider } from "@prisma/client"
import { ApiError } from "../api"
import { prisma } from "../prisma"
import {
  checkoutSessionAccessTokenSchema,
  checkoutSessionPublicIdSchema,
} from "../validation/checkout-session"

export interface CheckoutConfirmationSession {
  publicId: string
  accessToken: string | null
  confirmationNumber: string
  status: "PENDING" | "PAYMENT_STARTED" | "PAID" | "EXPIRED" | "CANCELLED"
  currency: string
  pickupDate: string
  pickupTime: string
  returnDate: string
  returnTime: string
  pickupLocation: string
  returnLocation: string | null
  sameReturnLocation: boolean
  rentalDays: number
  couponCode: string | null
  couponDiscountCents: number
  subtotalExGstCents: number
  gstRatePercent: number
  gstCents: number
  totalIncGstCents: number
  grandTotalCents: number
  amountDueNowCents: number
  remainingBalanceCents: number
  paymentOption: "FULL" | "DEPOSIT_15" | "DEPOSIT_25"
  paymentProvider: PaymentProvider | null
  providerCheckoutId: string | null
  car: {
    name: string
  }
}

export interface CheckoutConfirmationDataStore {
  getSession(input: { publicId: string; accessToken: string }): Promise<CheckoutConfirmationSession | null>
}

interface GetCheckoutConfirmationDependencies {
  dataStore?: CheckoutConfirmationDataStore
}

const prismaCheckoutConfirmationDataStore: CheckoutConfirmationDataStore = {
  async getSession(input) {
    const session = await prisma.checkoutSession.findFirst({
      where: {
        publicId: input.publicId,
        accessToken: input.accessToken,
      },
      select: {
        publicId: true,
        accessToken: true,
        confirmationNumber: true,
        status: true,
        currency: true,
        pickupDate: true,
        pickupTime: true,
        returnDate: true,
        returnTime: true,
        pickupLocation: true,
        returnLocation: true,
        sameReturnLocation: true,
        rentalDays: true,
        couponCode: true,
        couponDiscountCents: true,
        subtotalExGstCents: true,
        gstRatePercent: true,
        gstCents: true,
        totalIncGstCents: true,
        grandTotalCents: true,
        amountDueNowCents: true,
        remainingBalanceCents: true,
        paymentOption: true,
        paymentProvider: true,
        providerCheckoutId: true,
        car: {
          select: {
            name: true,
          },
        },
      },
    })

    if (!session) {
      return null
    }

    return session
  },
}

export async function getCheckoutConfirmation(
  rawSearchParams: {
    sessionId?: string | string[]
    accessToken?: string | string[]
    [key: string]: unknown
  },
  dependencies: GetCheckoutConfirmationDependencies = {},
) {
  const sessionId = getSingleSearchParam(rawSearchParams.sessionId)
  const accessToken = getSingleSearchParam(rawSearchParams.accessToken)
  const parsedSessionId = sessionId ? checkoutSessionPublicIdSchema.safeParse(sessionId) : null
  const parsedAccessToken = accessToken ? checkoutSessionAccessTokenSchema.safeParse(accessToken) : null

  if (sessionId && !parsedSessionId?.success) {
    throw new ApiError("Checkout session was not found.", 404)
  }

  if (accessToken && !parsedAccessToken?.success) {
    throw new ApiError("Checkout session was not found.", 404)
  }

  if (!parsedSessionId?.success || !parsedAccessToken?.success) {
    throw new ApiError("Checkout session was not found.", 404)
  }

  const dataStore = dependencies.dataStore ?? prismaCheckoutConfirmationDataStore
  const session = await dataStore.getSession({
    publicId: parsedSessionId.data,
    accessToken: parsedAccessToken.data,
  })

  if (!session?.accessToken) {
    throw new ApiError("Checkout session was not found.", 404)
  }

  return {
    sessionId: session.publicId,
    accessToken: session.accessToken,
    confirmationNumber: session.confirmationNumber,
    paymentProvider: session.paymentProvider,
    paymentReference: session.providerCheckoutId ?? session.confirmationNumber,
    status: session.status,
    carName: session.car.name,
    currency: session.currency,
    pickupDate: session.pickupDate,
    pickupTime: session.pickupTime,
    returnDate: session.returnDate,
    returnTime: session.returnTime,
    pickupLocation: session.pickupLocation,
    returnLocation: session.sameReturnLocation ? session.pickupLocation : session.returnLocation,
    rentalDays: session.rentalDays,
    couponCode: session.couponCode,
    couponDiscountCents: session.couponDiscountCents,
    subtotalExGstCents: session.subtotalExGstCents,
    gstRatePercent: session.gstRatePercent,
    gstCents: session.gstCents,
    totalIncGstCents: session.totalIncGstCents,
    grandTotalCents: session.grandTotalCents,
    amountDueNowCents: session.amountDueNowCents,
    remainingBalanceCents: session.remainingBalanceCents,
    paymentOption: session.paymentOption,
  }
}

function getSingleSearchParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value
}
