-- CreateIndex
CREATE INDEX `BlogPost_publishedAt_createdAt_idx` ON `BlogPost`(`publishedAt`, `createdAt`);

-- CreateIndex
CREATE INDEX `Car_brand_idx` ON `Car`(`brand`);

-- CreateIndex
CREATE INDEX `Car_pricePerDay_idx` ON `Car`(`pricePerDay`);

-- CreateIndex
CREATE INDEX `Car_featured_updatedAt_idx` ON `Car`(`featured`, `updatedAt`);

-- CreateIndex
CREATE INDEX `CarSpecification_type_idx` ON `CarSpecification`(`type`);
