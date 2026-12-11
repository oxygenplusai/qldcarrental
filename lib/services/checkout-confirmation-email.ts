import { PaymentProvider, Prisma } from "@prisma/client"
import { z } from "zod"
import { logPaymentEvent } from "../payment-logging"
import { prisma } from "../prisma"
import { resolveSiteOrigin } from "../seo/site-origin"
import { sendCloudflareEmail, type SendCloudflareEmailInput, type SendCloudflareEmailResult } from "../cloudflare-email"

const emailRetryAfterMs = 10 * 60 * 1_000
const defaultOwnerNotificationEmails = ["sales@qldcarhire.com.au", "Narutospeakingtt@gmail.com"]
const ownerNotificationEmailSchema = z.string().trim().email()

interface EmailCarDetails {
  name: string
  brand: string
  year: number | null
  specification: {
    type: string
    mileage: string
    engineSize: string
    fuelType: string | null
    bluetooth: boolean
    cruiseControl: boolean
    aux: boolean
    usb: boolean
    seatingCapacity: number
    luggage: number
    navigation: boolean
    sunRoof: boolean
    reverseCamera: boolean
    parkingSensor: string
  } | null
  includes: {
    securityAmount: string
    deliveryCharges: string
    freeCancellation: boolean
    freeDelivery30Days: boolean
    support24x7: boolean
    paymentType: string
  } | null
}

interface CheckoutConfirmationEmailSession {
  id: string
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
  dailyRateCents: number
  baseRentalSubtotalCents: number
  couponCode: string | null
  couponDiscountCents: number
  extrasTotalCents: number
  coverageTotalCents: number
  subtotalExGstCents: number
  gstRatePercent: number
  gstCents: number
  totalIncGstCents: number
  grandTotalCents: number
  amountDueNowCents: number
  remainingBalanceCents: number
  paymentOption: "FULL" | "DEPOSIT_15" | "DEPOSIT_25"
  quoteSnapshot: Prisma.JsonValue
  customerDetails: Prisma.JsonValue
  paymentProvider: PaymentProvider | null
  providerCheckoutId: string | null
  providerPaymentId: string | null
  paidAt: Date | null
  confirmationEmailStatus: "SENDING" | "SENT" | "FAILED" | null
  ownerEmailStatus: "SENDING" | "SENT" | "FAILED" | null
  car: EmailCarDetails
}

interface CheckoutConfirmationEmailDataStore {
  getPaidSession(sessionId: string): Promise<CheckoutConfirmationEmailSession | null>
  claimSend(sessionId: string, recipient: string, now: Date): Promise<boolean>
  markSent(sessionId: string, result: SendCloudflareEmailResult, now: Date): Promise<void>
  markFailed(sessionId: string, errorMessage: string, now: Date): Promise<void>
  claimOwnerSend?(sessionId: string, recipient: string, now: Date): Promise<boolean>
  markOwnerSent?(sessionId: string, result: SendCloudflareEmailResult, now: Date): Promise<void>
  markOwnerFailed?(sessionId: string, errorMessage: string, now: Date): Promise<void>
}

interface SendCheckoutConfirmationEmailDependencies {
  dataStore?: CheckoutConfirmationEmailDataStore
  emailSender?: (input: SendCloudflareEmailInput) => Promise<SendCloudflareEmailResult>
  logger?: Pick<Console, "error">
  now?: Date
}

export interface CheckoutConfirmationEmailResult {
  sent: boolean
  skippedReason?:
    | "not-found"
    | "not-paid"
    | "already-sent"
    | "already-claimed"
    | "missing-recipient"
    | "send-failed"
}

export interface CheckoutNotificationEmailsResult {
  customer: CheckoutConfirmationEmailResult
  owner: CheckoutConfirmationEmailResult
}

const prismaCheckoutConfirmationEmailDataStore: CheckoutConfirmationEmailDataStore = {
  async getPaidSession(sessionId) {
    const session = await prisma.checkoutSession.findUnique({
      where: {
        id: sessionId,
      },
      select: {
        id: true,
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
        dailyRateCents: true,
        baseRentalSubtotalCents: true,
        couponCode: true,
        couponDiscountCents: true,
        extrasTotalCents: true,
        coverageTotalCents: true,
        subtotalExGstCents: true,
        gstRatePercent: true,
        gstCents: true,
        totalIncGstCents: true,
        grandTotalCents: true,
        amountDueNowCents: true,
        remainingBalanceCents: true,
        paymentOption: true,
        quoteSnapshot: true,
        customerDetails: true,
        paymentProvider: true,
        providerCheckoutId: true,
        providerPaymentId: true,
        paidAt: true,
        confirmationEmailStatus: true,
        ownerEmailStatus: true,
        car: {
          select: {
            name: true,
            brand: true,
            year: true,
            specification: {
              select: {
                type: true,
                mileage: true,
                engineSize: true,
                fuelType: true,
                bluetooth: true,
                cruiseControl: true,
                aux: true,
                usb: true,
                seatingCapacity: true,
                luggage: true,
                navigation: true,
                sunRoof: true,
                reverseCamera: true,
                parkingSensor: true,
              },
            },
            includes: {
              select: {
                securityAmount: true,
                deliveryCharges: true,
                freeCancellation: true,
                freeDelivery30Days: true,
                support24x7: true,
                paymentType: true,
              },
            },
          },
        },
      },
    })

    if (!session) {
      return null
    }

    return session
  },
  async claimSend(sessionId, recipient, now) {
    const staleSendingBefore = new Date(now.getTime() - emailRetryAfterMs)
    const result = await prisma.checkoutSession.updateMany({
      where: {
        id: sessionId,
        status: "PAID",
        OR: [
          {
            confirmationEmailStatus: null,
          },
          {
            confirmationEmailStatus: "FAILED",
          },
          {
            confirmationEmailStatus: "SENDING",
            confirmationEmailLastAttemptAt: {
              lt: staleSendingBefore,
            },
          },
        ],
      },
      data: {
        confirmationEmailStatus: "SENDING",
        confirmationEmailRecipient: recipient,
        confirmationEmailError: null,
        confirmationEmailLastAttemptAt: now,
      },
    })

    return result.count === 1
  },
  async markSent(sessionId, result, now) {
    await prisma.checkoutSession.update({
      where: {
        id: sessionId,
      },
      data: {
        confirmationEmailStatus: "SENT",
        confirmationEmailSentAt: now,
        confirmationEmailMessageId: result.messageId,
        confirmationEmailError: null,
      },
    })
  },
  async markFailed(sessionId, errorMessage, now) {
    await prisma.checkoutSession.update({
      where: {
        id: sessionId,
      },
      data: {
        confirmationEmailStatus: "FAILED",
        confirmationEmailError: errorMessage.slice(0, 512),
        confirmationEmailLastAttemptAt: now,
      },
    })
  },
  async claimOwnerSend(sessionId, recipient, now) {
    const staleSendingBefore = new Date(now.getTime() - emailRetryAfterMs)
    const result = await prisma.checkoutSession.updateMany({
      where: {
        id: sessionId,
        status: "PAID",
        OR: [
          {
            ownerEmailStatus: null,
          },
          {
            ownerEmailStatus: "FAILED",
          },
          {
            ownerEmailStatus: "SENDING",
            ownerEmailLastAttemptAt: {
              lt: staleSendingBefore,
            },
          },
        ],
      },
      data: {
        ownerEmailStatus: "SENDING",
        ownerEmailRecipient: recipient,
        ownerEmailError: null,
        ownerEmailLastAttemptAt: now,
      },
    })

    return result.count === 1
  },
  async markOwnerSent(sessionId, result, now) {
    await prisma.checkoutSession.update({
      where: {
        id: sessionId,
      },
      data: {
        ownerEmailStatus: "SENT",
        ownerEmailSentAt: now,
        ownerEmailMessageId: result.messageId,
        ownerEmailError: null,
      },
    })
  },
  async markOwnerFailed(sessionId, errorMessage, now) {
    await prisma.checkoutSession.update({
      where: {
        id: sessionId,
      },
      data: {
        ownerEmailStatus: "FAILED",
        ownerEmailError: errorMessage.slice(0, 512),
        ownerEmailLastAttemptAt: now,
      },
    })
  },
}

export async function sendCheckoutNotificationEmailsForSession(
  sessionId: string,
  dependencies: SendCheckoutConfirmationEmailDependencies = {}
): Promise<CheckoutNotificationEmailsResult> {
  const [customer, owner] = await Promise.all([
    settleEmailSend(() => sendCheckoutConfirmationEmailForSession(sessionId, dependencies)),
    settleEmailSend(() => sendOwnerBookingNotificationEmailForSession(sessionId, dependencies)),
  ])

  return { customer, owner }
}

export async function sendCheckoutConfirmationEmailForSession(
  sessionId: string,
  dependencies: SendCheckoutConfirmationEmailDependencies = {}
): Promise<CheckoutConfirmationEmailResult> {
  const dataStore = dependencies.dataStore ?? prismaCheckoutConfirmationEmailDataStore
  const emailSender = dependencies.emailSender ?? sendCloudflareEmail
  const logger = dependencies.logger ?? console
  const now = dependencies.now ?? new Date()
  const session = await dataStore.getPaidSession(sessionId)

  if (!session) {
    return { sent: false, skippedReason: "not-found" }
  }

  if (session.status !== "PAID") {
    return { sent: false, skippedReason: "not-paid" }
  }

  if (session.confirmationEmailStatus === "SENT") {
    return { sent: false, skippedReason: "already-sent" }
  }

  const customer = getCheckoutCustomerDetails(session.customerDetails)

  if (!customer.email) {
    await dataStore.markFailed(session.id, "Customer email address is missing.", now)
    return { sent: false, skippedReason: "missing-recipient" }
  }

  const claimed = await dataStore.claimSend(session.id, customer.email, now)

  if (!claimed) {
    const latestSession = await dataStore.getPaidSession(session.id)
    return {
      sent: false,
      skippedReason: latestSession?.confirmationEmailStatus === "SENT" ? "already-sent" : "already-claimed",
    }
  }

  try {
    const email = buildCheckoutConfirmationEmail(session, customer)
    const result = await emailSender(email)

    await dataStore.markSent(session.id, result, now)

    return { sent: true }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to send confirmation email."

    try {
      await dataStore.markFailed(session.id, message, now)
    } catch (markFailedError) {
      logPaymentEvent(
        "error",
        "Unable to mark checkout confirmation email as failed.",
        {
          category: "payment_confirmation_email_failed",
          provider: session.paymentProvider,
          checkoutSessionId: session.id,
          checkoutPublicId: session.publicId,
          confirmationNumber: session.confirmationNumber,
          providerCheckoutId: session.providerCheckoutId,
          error: markFailedError,
        },
        logger
      )
    }
    logPaymentEvent(
      "error",
      "Checkout confirmation email delivery failed.",
      {
        category: "payment_confirmation_email_failed",
        provider: session.paymentProvider,
        checkoutSessionId: session.id,
        checkoutPublicId: session.publicId,
        confirmationNumber: session.confirmationNumber,
        providerCheckoutId: session.providerCheckoutId,
        error,
      },
      logger
    )
    throw error
  }
}

export async function sendOwnerBookingNotificationEmailForSession(
  sessionId: string,
  dependencies: SendCheckoutConfirmationEmailDependencies = {}
): Promise<CheckoutConfirmationEmailResult> {
  const dataStore = dependencies.dataStore ?? prismaCheckoutConfirmationEmailDataStore
  const emailSender = dependencies.emailSender ?? sendCloudflareEmail
  const logger = dependencies.logger ?? console
  const now = dependencies.now ?? new Date()
  const session = await dataStore.getPaidSession(sessionId)

  if (!session) {
    return { sent: false, skippedReason: "not-found" }
  }

  if (session.status !== "PAID") {
    return { sent: false, skippedReason: "not-paid" }
  }

  if (session.ownerEmailStatus === "SENT") {
    return { sent: false, skippedReason: "already-sent" }
  }

  const ownerEmails = getOwnerNotificationEmails()
  const ownerEmailTrackingValue = ownerEmails.join(", ")
  const claimOwnerSend = dataStore.claimOwnerSend
  const markOwnerSent = dataStore.markOwnerSent
  const markOwnerFailed = dataStore.markOwnerFailed

  if (!claimOwnerSend || !markOwnerSent || !markOwnerFailed) {
    throw new Error("Owner email data store methods are not configured.")
  }

  const claimed = await claimOwnerSend(session.id, ownerEmailTrackingValue, now)

  if (!claimed) {
    const latestSession = await dataStore.getPaidSession(session.id)
    return {
      sent: false,
      skippedReason: latestSession?.ownerEmailStatus === "SENT" ? "already-sent" : "already-claimed",
    }
  }

  try {
    const email = buildOwnerBookingNotificationEmail(session, getCheckoutCustomerDetails(session.customerDetails), ownerEmails)
    const result = await emailSender(email)

    await markOwnerSent(session.id, result, now)

    return { sent: true }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to send owner booking notification email."

    try {
      await markOwnerFailed(session.id, message, now)
    } catch (markFailedError) {
      logPaymentEvent(
        "error",
        "Unable to mark owner booking notification email as failed.",
        {
          category: "payment_confirmation_email_failed",
          provider: session.paymentProvider,
          checkoutSessionId: session.id,
          checkoutPublicId: session.publicId,
          confirmationNumber: session.confirmationNumber,
          providerCheckoutId: session.providerCheckoutId,
          error: markFailedError,
        },
        logger
      )
    }
    logPaymentEvent(
      "error",
      "Owner booking notification email delivery failed.",
      {
        category: "payment_confirmation_email_failed",
        provider: session.paymentProvider,
        checkoutSessionId: session.id,
        checkoutPublicId: session.publicId,
        confirmationNumber: session.confirmationNumber,
        providerCheckoutId: session.providerCheckoutId,
        error,
      },
      logger
    )
    throw error
  }
}

export function buildCheckoutConfirmationEmail(
  session: CheckoutConfirmationEmailSession,
  customer: CheckoutConfirmationEmailCustomer = getCheckoutCustomerDetails(session.customerDetails)
): SendCloudflareEmailInput {
  const quote = getQuoteSnapshot(session.quoteSnapshot)
  const car = quote.car ?? session.car
  const customerName = customer.fullName || "Customer"
  const confirmationUrl = buildConfirmationUrl(session.publicId, session.accessToken)
  const carLabel = [car.year, car.brand, car.name].filter(Boolean).join(" ")
  const features = getCarFeatureRows(car)
  const includes = getRentalIncludeRows(car)
  const extras = quote.extras.length > 0 ? quote.extras : []
  const rentalRateLabel = formatRentalRateLabelFromSnapshot(quote, session)
  const rentalSubtotalCents = quote.rentalSubtotalCents ?? session.baseRentalSubtotalCents
  const subject = `Queensland Car Rental confirmation ${session.confirmationNumber}`
  const html = buildHtmlEmail({
    session,
    customerName,
    confirmationUrl,
    carLabel,
    features,
    includes,
    extras,
    coverageLabel: quote.coverageLabel,
    rentalRateLabel,
    rentalSubtotalCents,
  })
  const text = buildTextEmail({
    session,
    customerName,
    confirmationUrl,
    carLabel,
    features,
    includes,
    extras,
    coverageLabel: quote.coverageLabel,
    rentalRateLabel,
    rentalSubtotalCents,
  })

  return {
    to: customer.email ?? "",
    subject,
    html,
    text,
  }
}

export function buildOwnerBookingNotificationEmail(
  session: CheckoutConfirmationEmailSession,
  customer: CheckoutConfirmationEmailCustomer = getCheckoutCustomerDetails(session.customerDetails),
  ownerEmail: string | string[] = getOwnerNotificationEmails()
): SendCloudflareEmailInput {
  const quote = getQuoteSnapshot(session.quoteSnapshot)
  const car = quote.car ?? session.car
  const customerName = customer.fullName || "Customer"
  const confirmationUrl = buildConfirmationUrl(session.publicId, session.accessToken)
  const carLabel = [car.year, car.brand, car.name].filter(Boolean).join(" ")
  const features = getCarFeatureRows(car)
  const includes = getRentalIncludeRows(car)
  const extras = quote.extras.length > 0 ? quote.extras : []
  const rentalRateLabel = formatRentalRateLabelFromSnapshot(quote, session)
  const rentalSubtotalCents = quote.rentalSubtotalCents ?? session.baseRentalSubtotalCents
  const subject = `New paid booking ${session.confirmationNumber}`
  const renderData = {
    session,
    customerName,
    confirmationUrl,
    carLabel,
    features,
    includes,
    extras,
    coverageLabel: quote.coverageLabel,
    rentalRateLabel,
    rentalSubtotalCents,
    customer,
  }

  return {
    to: ownerEmail,
    subject,
    html: buildOwnerHtmlEmail(renderData),
    text: buildOwnerTextEmail(renderData),
    replyTo: customer.email,
  }
}

interface CheckoutConfirmationEmailCustomer {
  fullName?: string
  email?: string
  phone?: string
  city?: string
  addressLine?: string
  countryOfOrigin?: string
  comments?: string
}

interface QuoteSnapshot {
  rateType?: "DAILY" | "WEEKLY" | "MONTHLY"
  baseRateCents?: number
  rentalSubtotalCents?: number
  extras: Array<{
    name: string
    pricingType: "PER_DAY" | "ONE_TIME"
    unitAmountCents: number
    quantity: number
    lineTotalCents: number
  }>
  coverageLabel: string
  car?: EmailCarDetails
}

const emailCarDetailsSchema = z.object({
  name: z.string(),
  brand: z.string(),
  year: z.number().int().nullable(),
  specification: z
    .object({
      type: z.string(),
      mileage: z.string(),
      engineSize: z.string(),
      fuelType: z.string().nullable(),
      bluetooth: z.boolean(),
      cruiseControl: z.boolean(),
      aux: z.boolean(),
      usb: z.boolean(),
      seatingCapacity: z.number().int(),
      luggage: z.number().int(),
      navigation: z.boolean(),
      sunRoof: z.boolean(),
      reverseCamera: z.boolean(),
      parkingSensor: z.string(),
    })
    .nullable(),
  includes: z
    .object({
      securityAmount: z.string(),
      deliveryCharges: z.string(),
      freeCancellation: z.boolean(),
      freeDelivery30Days: z.boolean(),
      support24x7: z.boolean(),
      paymentType: z.string(),
    })
    .nullable(),
})

interface EmailRenderData {
  session: CheckoutConfirmationEmailSession
  customerName: string
  confirmationUrl: string
  carLabel: string
  features: Array<[string, string]>
  includes: string[]
  extras: QuoteSnapshot["extras"]
  coverageLabel: string
  rentalRateLabel: string
  rentalSubtotalCents: number
  customer?: CheckoutConfirmationEmailCustomer
}

function buildHtmlEmail(data: EmailRenderData) {
  const {
    session,
    customerName,
    confirmationUrl,
    carLabel,
    features,
    includes,
    extras,
    coverageLabel,
    rentalRateLabel,
    rentalSubtotalCents,
  } = data
  const paymentOption =
    session.paymentOption === "DEPOSIT_25"
      ? "Partial prepayment 25%"
      : session.paymentOption === "DEPOSIT_15"
        ? "Partial prepayment 15%"
        : "Full payment"
  const providerName = getPaymentProviderName(session.paymentProvider)
  const paymentReference = getPaymentReference(session)
  const paidDate = session.paidAt ? formatDateTime(session.paidAt) : `Confirmed by ${providerName}`

  return `<!doctype html>
<html>
  <body style="margin:0;background:#f6f7f9;font-family:Arial,Helvetica,sans-serif;color:#111827;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f6f7f9;padding:24px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:680px;background:#ffffff;border:1px solid #f3d1d1;border-radius:10px;overflow:hidden;">
            <tr>
              <td style="background:#0F4C81;padding:24px 28px;color:#ffffff;">
                <div style="font-size:13px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;">Payment confirmed</div>
                <h1 style="margin:8px 0 0;font-size:26px;line-height:1.2;">Queensland Car Rental</h1>
                <p style="margin:10px 0 0;font-size:15px;line-height:1.6;">Thanks ${escapeHtml(customerName)}. Your payment has been confirmed and your rental request is ready for handover review.</p>
              </td>
            </tr>
            <tr>
              <td style="padding:24px 28px;">
                ${renderNotice("Order number", session.confirmationNumber)}
                ${renderSection("Rental Details", [
                  ["Selected car", carLabel],
                  ["Pickup", `${session.pickupDate} at ${session.pickupTime}`],
                  ["Return", `${session.returnDate} at ${session.returnTime}`],
                  ["Duration", `${session.rentalDays} ${session.rentalDays === 1 ? "day" : "days"}`],
                  ["Pickup location", session.pickupLocation],
                  ["Return location", session.sameReturnLocation ? session.pickupLocation : session.returnLocation || "To be confirmed"],
                ])}
                ${features.length > 0 ? renderSection("Vehicle Features", features) : ""}
                ${includes.length > 0 ? renderListSection("Your Rental Includes", includes) : ""}
                ${renderExtrasSection(extras)}
                ${renderSection("Payment Summary", [
                  ["Rental rate", rentalRateLabel],
                  ["Rental subtotal", formatCents(rentalSubtotalCents)],
                  ...(session.couponCode
                    ? [[`Coupon (${session.couponCode})`, `-${formatCents(session.couponDiscountCents)}`] as [string, string]]
                    : []),
                  ["Extras total", formatCents(session.extrasTotalCents)],
                  ["Coverage", `${coverageLabel}${session.coverageTotalCents > 0 ? ` (${formatCents(session.coverageTotalCents)})` : ""}`],
                  ["Subtotal", formatCents(session.subtotalExGstCents)],
                  [`GST (${session.gstRatePercent}%)`, formatCents(session.gstCents)],
                  ["Payment option", paymentOption],
                  ["Total incl. GST", formatCents(session.totalIncGstCents)],
                  ["Paid now", formatCents(session.amountDueNowCents)],
                  ["Remaining balance", formatCents(session.remainingBalanceCents)],
                  ["Paid at", paidDate],
                  [`${providerName} order`, paymentReference],
                ])}
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:22px;">
                  <tr>
                    <td>
                      <a href="${escapeAttribute(confirmationUrl)}" style="display:inline-block;background:#0F4C81;color:#ffffff;text-decoration:none;font-weight:700;border-radius:8px;padding:12px 18px;">View Confirmation</a>
                    </td>
                  </tr>
                </table>
                <p style="margin:24px 0 0;color:#6b7280;font-size:12px;line-height:1.6;">Please keep this email for your records. Queensland Car Rental may contact you if any handover details need to be confirmed.</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`
}

function buildTextEmail(data: EmailRenderData) {
  const {
    session,
    customerName,
    confirmationUrl,
    carLabel,
    features,
    includes,
    extras,
    coverageLabel,
    rentalRateLabel,
    rentalSubtotalCents,
  } = data
  const providerName = getPaymentProviderName(session.paymentProvider)
  const paymentReference = getPaymentReference(session)
  const lines = [
    `Queensland Car Rental payment confirmed`,
    ``,
    `Thanks ${customerName}. Your payment has been confirmed.`,
    ``,
    `Order number: ${session.confirmationNumber}`,
    `Selected car: ${carLabel}`,
    `Pickup: ${session.pickupDate} at ${session.pickupTime}`,
    `Return: ${session.returnDate} at ${session.returnTime}`,
    `Duration: ${session.rentalDays} ${session.rentalDays === 1 ? "day" : "days"}`,
    `Pickup location: ${session.pickupLocation}`,
    `Return location: ${session.sameReturnLocation ? session.pickupLocation : session.returnLocation || "To be confirmed"}`,
    ``,
  ]

  if (features.length > 0) {
    lines.push("Vehicle features:", ...features.map(([label, value]) => `- ${label}: ${value}`), "")
  }

  if (includes.length > 0) {
    lines.push("Your rental includes:", ...includes.map((item) => `- ${item}`), "")
  }

  lines.push(
    "Extras:",
    ...(extras.length > 0
      ? extras.map((extra) => `- ${extra.name}: ${formatCents(extra.lineTotalCents)}`)
      : ["- None selected"]),
    "",
    "Payment summary:",
    `Rental rate: ${rentalRateLabel}`,
    `Rental subtotal: ${formatCents(rentalSubtotalCents)}`,
    ...(session.couponCode
      ? [`Coupon (${session.couponCode}): -${formatCents(session.couponDiscountCents)}`]
      : []),
    `Extras total: ${formatCents(session.extrasTotalCents)}`,
    `Coverage: ${coverageLabel}${session.coverageTotalCents > 0 ? ` (${formatCents(session.coverageTotalCents)})` : ""}`,
    `Subtotal: ${formatCents(session.subtotalExGstCents)}`,
    `GST (${session.gstRatePercent}%): ${formatCents(session.gstCents)}`,
    `Payment option: ${
      session.paymentOption === "DEPOSIT_25"
        ? "Partial prepayment 25%"
        : session.paymentOption === "DEPOSIT_15"
          ? "Partial prepayment 15%"
          : "Full payment"
    }`,
    `Total incl. GST: ${formatCents(session.totalIncGstCents)}`,
    `Paid now: ${formatCents(session.amountDueNowCents)}`,
    `Remaining balance: ${formatCents(session.remainingBalanceCents)}`,
    `${providerName} order: ${paymentReference}`,
    "",
    `View confirmation: ${confirmationUrl}`
  )

  return lines.join("\n")
}

function buildOwnerHtmlEmail(data: EmailRenderData) {
  const {
    session,
    customerName,
    confirmationUrl,
    carLabel,
    features,
    includes,
    extras,
    coverageLabel,
    rentalRateLabel,
    rentalSubtotalCents,
    customer,
  } = data
  const paymentOption =
    session.paymentOption === "DEPOSIT_25"
      ? "Partial prepayment 25%"
      : session.paymentOption === "DEPOSIT_15"
        ? "Partial prepayment 15%"
        : "Full payment"
  const providerName = getPaymentProviderName(session.paymentProvider)
  const paymentReference = getPaymentReference(session)
  const paidDate = session.paidAt ? formatDateTime(session.paidAt) : `Confirmed by ${providerName}`

  return `<!doctype html>
<html>
  <body style="margin:0;background:#f6f7f9;font-family:Arial,Helvetica,sans-serif;color:#111827;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f6f7f9;padding:24px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:720px;background:#ffffff;border:1px solid #f3d1d1;border-radius:10px;overflow:hidden;">
            <tr>
              <td style="background:#0F4C81;padding:24px 28px;color:#ffffff;">
                <div style="font-size:13px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;">New paid booking</div>
                <h1 style="margin:8px 0 0;font-size:26px;line-height:1.2;">${escapeHtml(session.confirmationNumber)}</h1>
                <p style="margin:10px 0 0;font-size:15px;line-height:1.6;">A customer payment has been confirmed by ${providerName}. Review the rental details below for handover follow-up.</p>
              </td>
            </tr>
            <tr>
              <td style="padding:24px 28px;">
                ${renderNotice("Booking reference", session.confirmationNumber)}
                ${renderSection("Customer", [
                  ["Name", customerName],
                  ["Email", customer?.email || "Not provided"],
                  ["Phone", customer?.phone || "Not provided"],
                  ["City", customer?.city || "Not provided"],
                  ["Address", customer?.addressLine || "Not provided"],
                  ["Country of origin", customer?.countryOfOrigin || "Not provided"],
                  ...(customer?.comments ? [["Comments", customer.comments] as [string, string]] : []),
                ])}
                ${renderSection("Rental Details", [
                  ["Selected car", carLabel],
                  ["Pickup", `${session.pickupDate} at ${session.pickupTime}`],
                  ["Return", `${session.returnDate} at ${session.returnTime}`],
                  ["Duration", `${session.rentalDays} ${session.rentalDays === 1 ? "day" : "days"}`],
                  ["Pickup location", session.pickupLocation],
                  ["Return location", session.sameReturnLocation ? session.pickupLocation : session.returnLocation || "To be confirmed"],
                ])}
                ${features.length > 0 ? renderSection("Vehicle Features", features) : ""}
                ${includes.length > 0 ? renderListSection("Rental Includes", includes) : ""}
                ${renderExtrasSection(extras)}
                ${renderSection("Payment Summary", [
                  ["Rental rate", rentalRateLabel],
                  ["Rental subtotal", formatCents(rentalSubtotalCents)],
                  ...(session.couponCode
                    ? [[`Coupon (${session.couponCode})`, `-${formatCents(session.couponDiscountCents)}`] as [string, string]]
                    : []),
                  ["Extras total", formatCents(session.extrasTotalCents)],
                  ["Coverage", `${coverageLabel}${session.coverageTotalCents > 0 ? ` (${formatCents(session.coverageTotalCents)})` : ""}`],
                  ["Subtotal", formatCents(session.subtotalExGstCents)],
                  [`GST (${session.gstRatePercent}%)`, formatCents(session.gstCents)],
                  ["Payment option", paymentOption],
                  ["Total incl. GST", formatCents(session.totalIncGstCents)],
                  ["Paid now", formatCents(session.amountDueNowCents)],
                  ["Remaining balance", formatCents(session.remainingBalanceCents)],
                  ["Paid at", paidDate],
                  [`${providerName} order`, paymentReference],
                ])}
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:22px;">
                  <tr>
                    <td>
                      <a href="${escapeAttribute(confirmationUrl)}" style="display:inline-block;background:#0F4C81;color:#ffffff;text-decoration:none;font-weight:700;border-radius:8px;padding:12px 18px;">Open Confirmation</a>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`
}

function buildOwnerTextEmail(data: EmailRenderData) {
  const {
    session,
    customerName,
    confirmationUrl,
    carLabel,
    features,
    includes,
    extras,
    coverageLabel,
    rentalRateLabel,
    rentalSubtotalCents,
    customer,
  } = data
  const providerName = getPaymentProviderName(session.paymentProvider)
  const paymentReference = getPaymentReference(session)
  const lines = [
    `New paid booking: ${session.confirmationNumber}`,
    "",
    "Customer:",
    `Name: ${customerName}`,
    `Email: ${customer?.email || "Not provided"}`,
    `Phone: ${customer?.phone || "Not provided"}`,
    `City: ${customer?.city || "Not provided"}`,
    `Address: ${customer?.addressLine || "Not provided"}`,
    `Country of origin: ${customer?.countryOfOrigin || "Not provided"}`,
    ...(customer?.comments ? [`Comments: ${customer.comments}`] : []),
    "",
    "Rental details:",
    `Selected car: ${carLabel}`,
    `Pickup: ${session.pickupDate} at ${session.pickupTime}`,
    `Return: ${session.returnDate} at ${session.returnTime}`,
    `Duration: ${session.rentalDays} ${session.rentalDays === 1 ? "day" : "days"}`,
    `Pickup location: ${session.pickupLocation}`,
    `Return location: ${session.sameReturnLocation ? session.pickupLocation : session.returnLocation || "To be confirmed"}`,
    "",
  ]

  if (features.length > 0) {
    lines.push("Vehicle features:", ...features.map(([label, value]) => `- ${label}: ${value}`), "")
  }

  if (includes.length > 0) {
    lines.push("Rental includes:", ...includes.map((item) => `- ${item}`), "")
  }

  lines.push(
    "Extras:",
    ...(extras.length > 0
      ? extras.map((extra) => `- ${extra.name}: ${formatCents(extra.lineTotalCents)}`)
      : ["- None selected"]),
    "",
    "Payment summary:",
    `Rental rate: ${rentalRateLabel}`,
    `Rental subtotal: ${formatCents(rentalSubtotalCents)}`,
    ...(session.couponCode
      ? [`Coupon (${session.couponCode}): -${formatCents(session.couponDiscountCents)}`]
      : []),
    `Extras total: ${formatCents(session.extrasTotalCents)}`,
    `Coverage: ${coverageLabel}${session.coverageTotalCents > 0 ? ` (${formatCents(session.coverageTotalCents)})` : ""}`,
    `Subtotal: ${formatCents(session.subtotalExGstCents)}`,
    `GST (${session.gstRatePercent}%): ${formatCents(session.gstCents)}`,
    `Payment option: ${
      session.paymentOption === "DEPOSIT_25"
        ? "Partial prepayment 25%"
        : session.paymentOption === "DEPOSIT_15"
          ? "Partial prepayment 15%"
          : "Full payment"
    }`,
    `Total incl. GST: ${formatCents(session.totalIncGstCents)}`,
    `Paid now: ${formatCents(session.amountDueNowCents)}`,
    `Remaining balance: ${formatCents(session.remainingBalanceCents)}`,
    `${providerName} order: ${paymentReference}`,
    "",
    `Confirmation page: ${confirmationUrl}`
  )

  return lines.join("\n")
}

function renderNotice(label: string, value: string) {
  return `<div style="margin-bottom:20px;border:1px solid #f3d1d1;background:#fff5f5;border-radius:9px;padding:16px 18px;">
    <div style="color:#6b7280;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;">${escapeHtml(label)}</div>
    <div style="margin-top:4px;color:#0F4C81;font-size:22px;font-weight:800;">${escapeHtml(value)}</div>
  </div>`
}

function renderSection(title: string, rows: Array<[string, string]>) {
  return `<h2 style="margin:24px 0 10px;font-size:18px;line-height:1.3;color:#111827;">${escapeHtml(title)}</h2>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">
    ${rows.map(([label, value]) => renderRow(label, value)).join("")}
  </table>`
}

function renderListSection(title: string, items: string[]) {
  return `<h2 style="margin:24px 0 10px;font-size:18px;line-height:1.3;color:#111827;">${escapeHtml(title)}</h2>
  <div style="border:1px solid #e5e7eb;border-radius:8px;padding:12px 14px;">
    ${items.map((item) => `<div style="padding:5px 0;color:#374151;font-size:14px;"><span style="color:#0F4C81;font-weight:700;">&#10003;</span> ${escapeHtml(item)}</div>`).join("")}
  </div>`
}

function renderExtrasSection(extras: QuoteSnapshot["extras"]) {
  const rows =
    extras.length > 0
      ? extras.map((extra) => [
          `${extra.name} (${extra.quantity} ${extra.pricingType === "PER_DAY" ? "day" : "item"})`,
          formatCents(extra.lineTotalCents),
        ] satisfies [string, string])
      : [["Optional extras", "None selected"] satisfies [string, string]]

  return renderSection("Extras", rows)
}

function renderRow(label: string, value: string) {
  return `<tr>
    <td style="border-top:1px solid #edf0f3;padding:10px 0;color:#6b7280;font-size:14px;vertical-align:top;">${escapeHtml(label)}</td>
    <td align="right" style="border-top:1px solid #edf0f3;padding:10px 0;color:#111827;font-size:14px;font-weight:700;vertical-align:top;">${escapeHtml(value)}</td>
  </tr>`
}

function getCheckoutCustomerDetails(value: Prisma.JsonValue): CheckoutConfirmationEmailCustomer {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {}
  }

  return {
    fullName: typeof value.fullName === "string" ? value.fullName : undefined,
    email: typeof value.email === "string" ? value.email : undefined,
    phone: typeof value.phone === "string" ? value.phone : undefined,
    city: typeof value.city === "string" ? value.city : undefined,
    addressLine: typeof value.addressLine === "string" ? value.addressLine : undefined,
    countryOfOrigin: typeof value.countryOfOrigin === "string" ? value.countryOfOrigin : undefined,
    comments: typeof value.comments === "string" ? value.comments : undefined,
  }
}

function getQuoteSnapshot(value: Prisma.JsonValue): QuoteSnapshot {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {
      extras: [],
      coverageLabel: "Standard AUD $5,000 excess",
    }
  }

  const extras = Array.isArray(value.extras)
    ? value.extras.flatMap((extra) => {
        if (!extra || typeof extra !== "object" || Array.isArray(extra)) {
          return []
        }

        const pricingType: "PER_DAY" | "ONE_TIME" = extra.pricingType === "PER_DAY" ? "PER_DAY" : "ONE_TIME"

        return [
          {
            name: typeof extra.name === "string" ? extra.name : "Extra",
            pricingType,
            unitAmountCents: typeof extra.unitAmountCents === "number" ? extra.unitAmountCents : 0,
            quantity: typeof extra.quantity === "number" ? extra.quantity : 1,
            lineTotalCents: typeof extra.lineTotalCents === "number" ? extra.lineTotalCents : 0,
          },
        ]
      })
    : []
  const coverage =
    value.coverage && typeof value.coverage === "object" && !Array.isArray(value.coverage)
      ? value.coverage
      : null
  const car = emailCarDetailsSchema.safeParse(value.car)

  return {
    rateType: value.rateType === "WEEKLY" || value.rateType === "MONTHLY" || value.rateType === "DAILY" ? value.rateType : undefined,
    baseRateCents: typeof value.baseRateCents === "number" ? value.baseRateCents : undefined,
    rentalSubtotalCents: typeof value.rentalSubtotalCents === "number" ? value.rentalSubtotalCents : undefined,
    extras,
    coverageLabel: typeof coverage?.label === "string" ? coverage.label : "Standard AUD $5,000 excess",
    car: car.success ? car.data : undefined,
  }
}

function formatRentalRateLabelFromSnapshot(quote: QuoteSnapshot, session: CheckoutConfirmationEmailSession) {
  if (typeof quote.baseRateCents !== "number") {
    return `${formatCents(session.dailyRateCents)} / day`
  }

  if (quote.rateType === "MONTHLY") {
    return `${formatCents(quote.baseRateCents)} / 30 days`
  }

  if (quote.rateType === "WEEKLY") {
    return `${formatCents(quote.baseRateCents)} / 7 days`
  }

  return `${formatCents(quote.baseRateCents)} / day`
}

function getCarFeatureRows(car: EmailCarDetails): Array<[string, string]> {
  const spec = car.specification

  if (!spec) {
    return []
  }

  return [
    ["Vehicle type", spec.type],
    ["Seats", `${spec.seatingCapacity}`],
    ["Mileage", spec.mileage],
    ["Engine", spec.engineSize],
    ...(spec.fuelType ? ([["Fuel", spec.fuelType]] as Array<[string, string]>) : []),
    ...(spec.bluetooth ? ([["Bluetooth", "Included"]] as Array<[string, string]>) : []),
    ...(spec.usb ? ([["USB", "Included"]] as Array<[string, string]>) : []),
    ...(spec.aux ? ([["AUX", "Included"]] as Array<[string, string]>) : []),
    ...(spec.cruiseControl ? ([["Cruise control", "Included"]] as Array<[string, string]>) : []),
    ...(spec.navigation ? ([["Navigation", "Included"]] as Array<[string, string]>) : []),
    ...(spec.reverseCamera ? ([["Reverse camera", "Included"]] as Array<[string, string]>) : []),
    ["Parking sensor", spec.parkingSensor],
    ["Luggage", `${spec.luggage}`],
  ]
}

function getRentalIncludeRows(car: EmailCarDetails) {
  const includes = car.includes

  if (!includes) {
    return []
  }

  return [
    includes.freeCancellation ? "Free modification before confirmation" : null,
    includes.support24x7 ? "Roadside assistance" : null,
    includes.freeDelivery30Days ? "Free delivery on eligible long rentals" : null,
    includes.securityAmount ? `Security amount: ${includes.securityAmount}` : null,
    includes.deliveryCharges ? `Delivery charges: ${includes.deliveryCharges}` : null,
    includes.paymentType ? `Payment type: ${includes.paymentType}` : null,
  ].filter((item): item is string => Boolean(item))
}

async function settleEmailSend(callback: () => Promise<CheckoutConfirmationEmailResult>) {
  try {
    return await callback()
  } catch {
    return { sent: false, skippedReason: "send-failed" as const }
  }
}

function getOwnerNotificationEmails() {
  const configured = process.env.CLOUDFLARE_OWNER_NOTIFICATION_EMAIL?.trim()
  const rawEmails = configured ? configured.split(",") : defaultOwnerNotificationEmails
  const emails = Array.from(
    new Map(
      rawEmails
        .map((email) => email.trim())
        .filter(Boolean)
        .map((email) => ownerNotificationEmailSchema.parse(email))
        .map((email) => [email.toLowerCase(), email] as const),
    ).values(),
  )

  if (emails.join(", ").length > 254) {
    throw new Error("Owner notification email configuration is too long.")
  }

  return emails.length > 0 ? emails : defaultOwnerNotificationEmails
}

function buildConfirmationUrl(publicId: string, accessToken: string | null) {
  const url = resolveSiteOrigin()
  url.pathname = "/checkout/confirmation"
  url.search = new URLSearchParams({
    sessionId: publicId,
    ...(accessToken ? { accessToken } : {}),
  }).toString()
  url.hash = ""

  return url.toString()
}

function formatCents(value: number) {
  return `AUD ${(value / 100).toLocaleString("en-AU", {
    minimumFractionDigits: Number.isInteger(value / 100) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`
}

function getPaymentProviderName(provider: PaymentProvider | null) {
  if (provider === PaymentProvider.STRIPE) {
    return "Stripe"
  }

  return "Payment provider"
}

function getPaymentReference(session: CheckoutConfirmationEmailSession) {
  return session.providerCheckoutId ?? session.providerPaymentId ?? "Confirmed"
}

function formatDateTime(date: Date) {
  return new Intl.DateTimeFormat("en-AU", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Australia/Brisbane",
  }).format(date)
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

function escapeAttribute(value: string) {
  return escapeHtml(value)
}
