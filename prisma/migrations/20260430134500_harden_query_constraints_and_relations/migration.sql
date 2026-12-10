-- Tighten column sizes to match validated inputs and widen URL/file storage where needed.
ALTER TABLE `Admin`
    MODIFY `name` VARCHAR(120) NOT NULL,
    MODIFY `passwordHash` VARCHAR(255) NOT NULL;

ALTER TABLE `BlogPost`
    MODIFY `title` VARCHAR(180) NOT NULL,
    MODIFY `featuredImageUrl` VARCHAR(512) NOT NULL,
    MODIFY `featuredImageFileName` VARCHAR(255) NOT NULL;

ALTER TABLE `Car`
    MODIFY `name` VARCHAR(160) NOT NULL,
    MODIFY `brand` VARCHAR(120) NOT NULL;

ALTER TABLE `CarImage`
    MODIFY `url` VARCHAR(512) NOT NULL,
    MODIFY `fileName` VARCHAR(255) NOT NULL;

ALTER TABLE `CarSpecification`
    MODIFY `type` VARCHAR(80) NOT NULL,
    MODIFY `mileage` VARCHAR(80) NOT NULL,
    MODIFY `engineSize` VARCHAR(80) NOT NULL,
    MODIFY `parkingSensor` VARCHAR(80) NOT NULL;

ALTER TABLE `CarInclude`
    MODIFY `securityAmount` VARCHAR(120) NOT NULL,
    MODIFY `deliveryCharges` VARCHAR(120) NOT NULL,
    MODIFY `paymentType` VARCHAR(120) NOT NULL;

ALTER TABLE `FilterCategory`
    MODIFY `name` VARCHAR(120) NOT NULL,
    MODIFY `slug` VARCHAR(120) NOT NULL;

ALTER TABLE `FilterOption`
    MODIFY `name` VARCHAR(120) NOT NULL,
    MODIFY `slug` VARCHAR(120) NOT NULL,
    MODIFY `logoUrl` VARCHAR(512) NULL,
    MODIFY `logoFileName` VARCHAR(255) NULL;

-- Prevent accidental cascade deletes for category/option records.
ALTER TABLE `FilterOption` DROP FOREIGN KEY `FilterOption_categoryId_fkey`;
ALTER TABLE `CarFilterOption` DROP FOREIGN KEY `CarFilterOption_optionId_fkey`;

ALTER TABLE `FilterOption`
    ADD CONSTRAINT `FilterOption_categoryId_fkey`
    FOREIGN KEY (`categoryId`) REFERENCES `FilterCategory`(`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `CarFilterOption`
    ADD CONSTRAINT `CarFilterOption_optionId_fkey`
    FOREIGN KEY (`optionId`) REFERENCES `FilterOption`(`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE;
