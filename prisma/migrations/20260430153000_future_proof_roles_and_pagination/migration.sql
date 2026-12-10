-- Add role support for future admin permission tiers.
ALTER TABLE `Admin`
    ADD COLUMN `role` ENUM('SUPER_ADMIN', 'CONTENT_MANAGER', 'INVENTORY_MANAGER', 'VIEWER') NOT NULL DEFAULT 'SUPER_ADMIN';

CREATE INDEX `Admin_role_idx` ON `Admin`(`role`);

-- Mark filter categories by kind/system ownership instead of relying on hardcoded slugs alone.
ALTER TABLE `FilterCategory`
    ADD COLUMN `kind` ENUM('BRAND', 'GENERIC') NOT NULL DEFAULT 'GENERIC',
    ADD COLUMN `isSystem` BOOLEAN NOT NULL DEFAULT false;

UPDATE `FilterCategory`
SET `kind` = 'BRAND', `isSystem` = true
WHERE `slug` = 'brand';

CREATE INDEX `FilterCategory_kind_sortOrder_idx` ON `FilterCategory`(`kind`, `sortOrder`);

-- Add pagination/filtering support indexes for larger datasets.
CREATE INDEX `Car_isListed_updatedAt_idx` ON `Car`(`isListed`, `updatedAt`);
CREATE INDEX `Car_isListed_pricePerDay_idx` ON `Car`(`isListed`, `pricePerDay`);
CREATE INDEX `FilterOption_categoryId_sortOrder_name_idx` ON `FilterOption`(`categoryId`, `sortOrder`, `name`);
