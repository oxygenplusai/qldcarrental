-- Add Stripe checkout metadata alongside the legacy Square columns. The legacy
-- columns are removed by the following migration after the application cutover.
ALTER TABLE `CheckoutSession`
    ADD COLUMN `paymentProvider` ENUM('STRIPE') NULL,
    ADD COLUMN `paymentEnvironment` ENUM('TEST', 'LIVE') NULL,
    ADD COLUMN `paymentIdempotencyKey` VARCHAR(192) NULL,
    ADD COLUMN `providerCheckoutId` VARCHAR(191) NULL,
    ADD COLUMN `providerCheckoutUrl` VARCHAR(512) NULL,
    ADD COLUMN `providerPaymentId` VARCHAR(191) NULL,
    ADD COLUMN `providerPaymentStatus` VARCHAR(40) NULL,
    ADD COLUMN `paymentStartedAt` DATETIME(3) NULL;

CREATE UNIQUE INDEX `CheckoutSession_paymentProvider_paymentIdempotencyKey_key` ON `CheckoutSession`(`paymentProvider`, `paymentIdempotencyKey`);
CREATE UNIQUE INDEX `CheckoutSession_paymentProvider_providerCheckoutId_key` ON `CheckoutSession`(`paymentProvider`, `providerCheckoutId`);
CREATE UNIQUE INDEX `CheckoutSession_paymentProvider_providerPaymentId_key` ON `CheckoutSession`(`paymentProvider`, `providerPaymentId`);
CREATE INDEX `CheckoutSession_paymentProvider_status_createdAt_idx` ON `CheckoutSession`(`paymentProvider`, `status`, `createdAt`);

-- Store provider webhook delivery state persistently for idempotent processing.
CREATE TABLE `PaymentWebhookEvent` (
    `id` VARCHAR(191) NOT NULL,
    `provider` ENUM('STRIPE') NOT NULL,
    `environment` ENUM('TEST', 'LIVE') NULL,
    `eventId` VARCHAR(191) NOT NULL,
    `type` VARCHAR(120) NOT NULL,
    `status` ENUM('PROCESSING', 'PROCESSED', 'FAILED') NOT NULL DEFAULT 'PROCESSING',
    `providerCheckoutId` VARCHAR(191) NULL,
    `providerPaymentId` VARCHAR(191) NULL,
    `checkoutSessionId` VARCHAR(191) NULL,
    `error` VARCHAR(512) NULL,
    `attempts` INTEGER NOT NULL DEFAULT 1,
    `receivedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `processedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `PaymentWebhookEvent_provider_eventId_key`(`provider`, `eventId`),
    INDEX `PaymentWebhookEvent_provider_status_createdAt_idx`(`provider`, `status`, `createdAt`),
    INDEX `PaymentWebhookEvent_providerCheckoutId_idx`(`providerCheckoutId`),
    INDEX `PaymentWebhookEvent_providerPaymentId_idx`(`providerPaymentId`),
    INDEX `PaymentWebhookEvent_checkoutSessionId_idx`(`checkoutSessionId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `PaymentWebhookEvent`
    ADD CONSTRAINT `PaymentWebhookEvent_checkoutSessionId_fkey`
    FOREIGN KEY (`checkoutSessionId`) REFERENCES `CheckoutSession`(`id`)
    ON DELETE SET NULL ON UPDATE CASCADE;
