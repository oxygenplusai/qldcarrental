export type PaymentLogCategory =
  | "payment_checkout_created"
  | "payment_checkout_reused"
  | "payment_checkout_creation_failed"
  | "payment_webhook_unknown_reference"
  | "payment_webhook_amount_mismatch"
  | "payment_webhook_duplicate_payment"
  | "payment_webhook_processed"
  | "payment_webhook_processing_failed"
  | "payment_confirmation_email_failed"

type PaymentLogLevel = "info" | "error"

interface PaymentLogger {
  info?: (...data: unknown[]) => void
  error?: (...data: unknown[]) => void
}

interface PaymentLogDetails {
  category?: PaymentLogCategory
  checkoutSessionId?: string | null
  checkoutPublicId?: string | null
  confirmationNumber?: string | null
  provider?: "STRIPE" | null
  providerPaymentId?: string | null
  providerCheckoutId?: string | null
  providerWebhookEventId?: string | null
  expectedAmountCents?: number | null
  receivedAmountCents?: number | null
  expectedCurrency?: string | null
  receivedCurrency?: string | null
  status?: string | null
  reason?: string | null
  error?: unknown
}

export function logPaymentEvent(
  level: PaymentLogLevel,
  message: string,
  details: PaymentLogDetails,
  logger: PaymentLogger = console
) {
  const logMethod = level === "error" ? logger.error : logger.info

  logMethod?.(message, sanitizePaymentLogDetails(details))
}

function sanitizePaymentLogDetails(details: PaymentLogDetails) {
  return {
    category: details.category,
    checkoutSessionId: details.checkoutSessionId,
    checkoutPublicId: details.checkoutPublicId,
    confirmationNumber: details.confirmationNumber,
    provider: details.provider,
    providerPaymentId: details.providerPaymentId,
    providerCheckoutId: details.providerCheckoutId,
    providerWebhookEventId: details.providerWebhookEventId,
    expectedAmountCents: details.expectedAmountCents,
    receivedAmountCents: details.receivedAmountCents,
    expectedCurrency: details.expectedCurrency,
    receivedCurrency: details.receivedCurrency,
    status: details.status,
    reason: details.reason,
    error: sanitizeError(details.error),
  }
}

function sanitizeError(error: unknown) {
  if (!error) {
    return undefined
  }

  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message,
    }
  }

  if (typeof error === "string") {
    return {
      message: error,
    }
  }

  return {
    message: "Non-error value thrown.",
  }
}
