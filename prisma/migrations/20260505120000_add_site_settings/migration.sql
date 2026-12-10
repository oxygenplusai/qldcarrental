CREATE TABLE `SiteSetting` (
  `key` VARCHAR(120) NOT NULL,
  `heroImageId` VARCHAR(191) NULL,
  `heroImageUrl` VARCHAR(512) NULL,
  `heroImageFileName` VARCHAR(255) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,

  PRIMARY KEY (`key`),
  INDEX `SiteSetting_heroImageId_idx` (`heroImageId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `SiteSetting`
  ADD CONSTRAINT `SiteSetting_heroImageId_fkey`
  FOREIGN KEY (`heroImageId`) REFERENCES `Image`(`id`)
  ON DELETE SET NULL ON UPDATE CASCADE;
