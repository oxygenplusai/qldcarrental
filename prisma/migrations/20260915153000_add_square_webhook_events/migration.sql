CREATE TABLE `SquareWebhookEvent` (
    `id` VARCHAR(191) NOT NULL,
    `eventId` VARCHAR(191) NOT NULL,
    `type` VARCHAR(120) NOT NULL,
    `status` ENUM('PROCESSING', 'PROCESSED', 'FAILED') NOT NULL DEFAULT 'PROCESSING',
    `squarePaymentId` VARCHAR(191) NULL,
    `squareOrderId` VARCHAR(191) NULL,
    `checkoutSessionId` VARCHAR(191) NULL,
    `error` VARCHAR(512) NULL,
    `attempts` INTEGER NOT NULL DEFAULT 1,
    `processedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `SquareWebhookEvent_eventId_key`(`eventId`),
    INDEX `SquareWebhookEvent_status_createdAt_idx`(`status`, `createdAt`),
    INDEX `SquareWebhookEvent_squarePaymentId_idx`(`squarePaymentId`),
    INDEX `SquareWebhookEvent_squareOrderId_idx`(`squareOrderId`),
    INDEX `SquareWebhookEvent_checkoutSessionId_idx`(`checkoutSessionId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `SquareWebhookEvent` ADD CONSTRAINT `SquareWebhookEvent_checkoutSessionId_fkey` FOREIGN KEY (`checkoutSessionId`) REFERENCES `CheckoutSession`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
