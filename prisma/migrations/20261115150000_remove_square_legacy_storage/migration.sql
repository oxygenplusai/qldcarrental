-- Square payment history remains available in the external database backup.
-- The application now stores only Stripe payment identifiers.
DROP TABLE `SquareWebhookEvent`;

-- Retire abandoned legacy payment attempts before their provider fields are
-- removed. Completed payments are already PAID and are not affected.
UPDATE `CheckoutSession`
SET
    `status` = 'EXPIRED',
    `paidAt` = NULL,
    `paidReservationKey` = NULL
WHERE `paymentProvider` IS NULL
  AND `status` = 'PAYMENT_STARTED'
  AND `expiresAt` <= CURRENT_TIMESTAMP(3);

-- paidAt and paidReservationKey are PAID-only invariants. Clear any other
-- historical values before Stripe begins using the reservation key to prevent
-- duplicate successful payments for the same rental request.
UPDATE `CheckoutSession`
SET
    `paidAt` = NULL,
    `paidReservationKey` = NULL
WHERE `status` <> 'PAID'
  AND (`paidAt` IS NOT NULL OR `paidReservationKey` IS NOT NULL);

-- Checkouts created before GST support were backfilled with their original
-- GST-exclusive totals and zero GST, but inherited a 10% rate default. Keep
-- the immutable charged amounts and accurately label those legacy snapshots.
UPDATE `CheckoutSession`
SET `gstRatePercent` = 0
WHERE `createdAt` < '2026-09-16 04:30:00.000'
  AND `gstRatePercent` = 10
  AND `gstCents` = 0
  AND `subtotalExGstCents` = `totalIncGstCents`
  AND `totalIncGstCents` = `grandTotalCents`;

ALTER TABLE `CheckoutSession`
    DROP INDEX `CheckoutSession_squareIdempotencyKey_key`,
    DROP INDEX `CheckoutSession_squarePaymentLinkId_key`,
    DROP INDEX `CheckoutSession_squareOrderId_key`,
    DROP INDEX `CheckoutSession_squarePaymentId_key`,
    DROP INDEX `CheckoutSession_squareOrderId_idx`,
    DROP INDEX `CheckoutSession_squarePaymentId_idx`,
    DROP COLUMN `squareEnvironment`,
    DROP COLUMN `squareIdempotencyKey`,
    DROP COLUMN `squarePaymentLinkId`,
    DROP COLUMN `squarePaymentLinkUrl`,
    DROP COLUMN `squareOrderId`,
    DROP COLUMN `squarePaymentId`,
    DROP COLUMN `squarePaymentStatus`,
    DROP COLUMN `squareReceiptNumber`,
    DROP COLUMN `squareReceiptUrl`,
    DROP COLUMN `squareCheckoutCreatedAt`;
