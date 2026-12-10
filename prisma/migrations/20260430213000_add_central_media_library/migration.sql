-- CreateTable
CREATE TABLE `Image` (
    `id` VARCHAR(191) NOT NULL,
    `url` VARCHAR(512) NOT NULL,
    `fileName` VARCHAR(255) NOT NULL,
    `mimeType` VARCHAR(80) NOT NULL,
    `size` INTEGER NOT NULL DEFAULT 0,
    `altText` VARCHAR(255) NULL,
    `kind` ENUM('LIBRARY', 'LEGACY_CAR', 'LEGACY_BLOG', 'LEGACY_BRAND') NOT NULL DEFAULT 'LIBRARY',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Image_url_key`(`url`),
    UNIQUE INDEX `Image_fileName_key`(`fileName`),
    INDEX `Image_createdAt_idx`(`createdAt`),
    INDEX `Image_kind_createdAt_idx`(`kind`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AlterTable
ALTER TABLE `BlogPost` ADD COLUMN `featuredImageId` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `CarImage` ADD COLUMN `imageId` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `FilterOption` ADD COLUMN `logoImageId` VARCHAR(191) NULL;

-- CreateIndex
CREATE INDEX `BlogPost_featuredImageId_idx` ON `BlogPost`(`featuredImageId`);

-- CreateIndex
CREATE INDEX `CarImage_imageId_idx` ON `CarImage`(`imageId`);

-- CreateIndex
CREATE INDEX `FilterOption_logoImageId_idx` ON `FilterOption`(`logoImageId`);

-- AddForeignKey
ALTER TABLE `BlogPost` ADD CONSTRAINT `BlogPost_featuredImageId_fkey` FOREIGN KEY (`featuredImageId`) REFERENCES `Image`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CarImage` ADD CONSTRAINT `CarImage_imageId_fkey` FOREIGN KEY (`imageId`) REFERENCES `Image`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `FilterOption` ADD CONSTRAINT `FilterOption_logoImageId_fkey` FOREIGN KEY (`logoImageId`) REFERENCES `Image`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
