-- CreateTable
CREATE TABLE `Coupon` (
    `id` VARCHAR(191) NOT NULL,
    `code` VARCHAR(32) NOT NULL,
    `discountType` ENUM('PERCENTAGE', 'FIXED_AMOUNT') NOT NULL,
    `percentageOffBasisPoints` INTEGER NULL,
    `fixedAmountCents` INTEGER NULL,
    `usageLimit` INTEGER NULL,
    `remainingUses` INTEGER NULL,
    `redeemedUses` INTEGER NOT NULL DEFAULT 0,
    `minimumRentalDays` INTEGER NULL,
    `startsOn` CHAR(10) NULL,
    `expiresOn` CHAR(10) NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `archivedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Coupon_code_key`(`code`),
    INDEX `Coupon_isActive_startsOn_expiresOn_idx`(`isActive`, `startsOn`, `expiresOn`),
    INDEX `Coupon_archivedAt_createdAt_idx`(`archivedAt`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CouponExcludedCar` (
    `couponId` VARCHAR(191) NOT NULL,
    `carId` VARCHAR(191) NOT NULL,

    INDEX `CouponExcludedCar_carId_idx`(`carId`),
    PRIMARY KEY (`couponId`, `carId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AlterTable
ALTER TABLE `CheckoutSession`
    ADD COLUMN `discountedBaseRentalSubtotalCents` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `couponId` VARCHAR(191) NULL,
    ADD COLUMN `couponCode` VARCHAR(32) NULL,
    ADD COLUMN `couponDiscountCents` INTEGER NOT NULL DEFAULT 0;

-- Preserve the original base subtotal for existing checkout sessions.
UPDATE `CheckoutSession`
SET `discountedBaseRentalSubtotalCents` = `baseRentalSubtotalCents`
WHERE `discountedBaseRentalSubtotalCents` = 0;

-- CreateTable
CREATE TABLE `CouponRedemption` (
    `id` VARCHAR(191) NOT NULL,
    `couponId` VARCHAR(191) NOT NULL,
    `checkoutSessionId` VARCHAR(191) NOT NULL,
    `status` ENUM('RESERVED', 'REDEEMED', 'RELEASED') NOT NULL DEFAULT 'RESERVED',
    `discountCents` INTEGER NOT NULL,
    `reservedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `expiresAt` DATETIME(3) NOT NULL,
    `redeemedAt` DATETIME(3) NULL,
    `releasedAt` DATETIME(3) NULL,

    UNIQUE INDEX `CouponRedemption_checkoutSessionId_key`(`checkoutSessionId`),
    INDEX `CouponRedemption_couponId_status_idx`(`couponId`, `status`),
    INDEX `CouponRedemption_status_expiresAt_idx`(`status`, `expiresAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `CheckoutSession_couponId_createdAt_idx` ON `CheckoutSession`(`couponId`, `createdAt`);

-- AddForeignKey
ALTER TABLE `CouponExcludedCar` ADD CONSTRAINT `CouponExcludedCar_couponId_fkey` FOREIGN KEY (`couponId`) REFERENCES `Coupon`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CouponExcludedCar` ADD CONSTRAINT `CouponExcludedCar_carId_fkey` FOREIGN KEY (`carId`) REFERENCES `Car`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CheckoutSession` ADD CONSTRAINT `CheckoutSession_couponId_fkey` FOREIGN KEY (`couponId`) REFERENCES `Coupon`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CouponRedemption` ADD CONSTRAINT `CouponRedemption_couponId_fkey` FOREIGN KEY (`couponId`) REFERENCES `Coupon`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CouponRedemption` ADD CONSTRAINT `CouponRedemption_checkoutSessionId_fkey` FOREIGN KEY (`checkoutSessionId`) REFERENCES `CheckoutSession`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
