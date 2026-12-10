-- CreateTable
CREATE TABLE `Admin` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `passwordHash` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Admin_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Car` (
    `id` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `brand` VARCHAR(191) NOT NULL,
    `featured` BOOLEAN NOT NULL DEFAULT false,
    `pricePerDay` INTEGER NOT NULL,
    `oldPricePerDay` INTEGER NULL,
    `pricePerWeek` INTEGER NULL,
    `oldPricePerWeek` INTEGER NULL,
    `pricePerMonth` INTEGER NULL,
    `oldPricePerMonth` INTEGER NULL,
    `description` TEXT NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Car_slug_key`(`slug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CarImage` (
    `id` VARCHAR(191) NOT NULL,
    `carId` VARCHAR(191) NOT NULL,
    `url` VARCHAR(191) NOT NULL,
    `fileName` VARCHAR(191) NOT NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `CarImage_carId_sortOrder_idx`(`carId`, `sortOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CarSpecification` (
    `id` VARCHAR(191) NOT NULL,
    `carId` VARCHAR(191) NOT NULL,
    `unlimitedMileage` BOOLEAN NOT NULL DEFAULT false,
    `type` VARCHAR(191) NOT NULL,
    `mileage` VARCHAR(191) NOT NULL,
    `engineSize` VARCHAR(191) NOT NULL,
    `bluetooth` BOOLEAN NOT NULL DEFAULT false,
    `cruiseControl` BOOLEAN NOT NULL DEFAULT false,
    `aux` BOOLEAN NOT NULL DEFAULT false,
    `usb` BOOLEAN NOT NULL DEFAULT false,
    `seatingCapacity` INTEGER NOT NULL,
    `luggage` INTEGER NOT NULL,
    `navigation` BOOLEAN NOT NULL DEFAULT false,
    `sunRoof` BOOLEAN NOT NULL DEFAULT false,
    `reverseCamera` BOOLEAN NOT NULL DEFAULT false,
    `parkingSensor` VARCHAR(191) NOT NULL,

    UNIQUE INDEX `CarSpecification_carId_key`(`carId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CarInclude` (
    `id` VARCHAR(191) NOT NULL,
    `carId` VARCHAR(191) NOT NULL,
    `securityAmount` VARCHAR(191) NOT NULL,
    `deliveryCharges` VARCHAR(191) NOT NULL,
    `freeCancellation` BOOLEAN NOT NULL DEFAULT true,
    `freeDelivery30Days` BOOLEAN NOT NULL DEFAULT false,
    `support24x7` BOOLEAN NOT NULL DEFAULT false,
    `paymentType` VARCHAR(191) NOT NULL,

    UNIQUE INDEX `CarInclude_carId_key`(`carId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `FilterCategory` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `FilterCategory_slug_key`(`slug`),
    UNIQUE INDEX `FilterCategory_name_key`(`name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `FilterOption` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `categoryId` VARCHAR(191) NOT NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `FilterOption_categoryId_sortOrder_idx`(`categoryId`, `sortOrder`),
    UNIQUE INDEX `FilterOption_categoryId_slug_key`(`categoryId`, `slug`),
    UNIQUE INDEX `FilterOption_categoryId_name_key`(`categoryId`, `name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CarFilterOption` (
    `carId` VARCHAR(191) NOT NULL,
    `optionId` VARCHAR(191) NOT NULL,
    `assignedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `CarFilterOption_optionId_idx`(`optionId`),
    PRIMARY KEY (`carId`, `optionId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `CarImage` ADD CONSTRAINT `CarImage_carId_fkey` FOREIGN KEY (`carId`) REFERENCES `Car`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CarSpecification` ADD CONSTRAINT `CarSpecification_carId_fkey` FOREIGN KEY (`carId`) REFERENCES `Car`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CarInclude` ADD CONSTRAINT `CarInclude_carId_fkey` FOREIGN KEY (`carId`) REFERENCES `Car`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `FilterOption` ADD CONSTRAINT `FilterOption_categoryId_fkey` FOREIGN KEY (`categoryId`) REFERENCES `FilterCategory`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CarFilterOption` ADD CONSTRAINT `CarFilterOption_carId_fkey` FOREIGN KEY (`carId`) REFERENCES `Car`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CarFilterOption` ADD CONSTRAINT `CarFilterOption_optionId_fkey` FOREIGN KEY (`optionId`) REFERENCES `FilterOption`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
