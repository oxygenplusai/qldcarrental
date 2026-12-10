CREATE TABLE `LocationState` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `slug` VARCHAR(120) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `LocationState_name_key`(`name`),
    UNIQUE INDEX `LocationState_slug_key`(`slug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `LocationCity` (
    `id` VARCHAR(191) NOT NULL,
    `stateId` VARCHAR(191) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `slug` VARCHAR(120) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `LocationCity_stateId_name_key`(`stateId`, `name`),
    UNIQUE INDEX `LocationCity_stateId_slug_key`(`stateId`, `slug`),
    INDEX `LocationCity_stateId_name_idx`(`stateId`, `name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `Car`
    ADD COLUMN `cityId` VARCHAR(191) NULL;

INSERT INTO `LocationState` (`id`, `name`, `slug`, `updatedAt`)
VALUES ('locstate_queensland', 'Queensland', 'queensland', CURRENT_TIMESTAMP(3));

INSERT INTO `LocationCity` (`id`, `stateId`, `name`, `slug`, `updatedAt`)
VALUES ('loccity_gold_coast', 'locstate_queensland', 'Gold Coast', 'gold-coast', CURRENT_TIMESTAMP(3));

UPDATE `Car`
SET `cityId` = 'loccity_gold_coast'
WHERE `cityId` IS NULL;

ALTER TABLE `Car`
    MODIFY `cityId` VARCHAR(191) NOT NULL;

CREATE INDEX `Car_cityId_idx` ON `Car`(`cityId`);
CREATE INDEX `Car_cityId_isListed_updatedAt_idx` ON `Car`(`cityId`, `isListed`, `updatedAt`);

ALTER TABLE `LocationCity`
    ADD CONSTRAINT `LocationCity_stateId_fkey`
    FOREIGN KEY (`stateId`) REFERENCES `LocationState`(`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `Car`
    ADD CONSTRAINT `Car_cityId_fkey`
    FOREIGN KEY (`cityId`) REFERENCES `LocationCity`(`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE;
