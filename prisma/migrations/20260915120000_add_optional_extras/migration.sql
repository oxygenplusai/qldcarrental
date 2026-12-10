CREATE TABLE `OptionalExtra` (
    `id` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(120) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `description` VARCHAR(255) NULL,
    `priceCents` INTEGER NOT NULL,
    `pricingType` ENUM('PER_DAY', 'ONE_TIME') NOT NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `OptionalExtra_slug_key`(`slug`),
    INDEX `OptionalExtra_isActive_sortOrder_idx`(`isActive`, `sortOrder`),
    INDEX `OptionalExtra_pricingType_idx`(`pricingType`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

INSERT INTO `OptionalExtra` (`id`, `slug`, `name`, `description`, `priceCents`, `pricingType`, `isActive`, `sortOrder`, `updatedAt`)
VALUES
    ('extra_child_seat', 'child-seat', 'Child seat', 'Suitable for family trips', 1200, 'PER_DAY', true, 10, CURRENT_TIMESTAMP(3)),
    ('extra_additional_driver', 'additional-driver', 'Additional driver', 'Add an approved driver for the car', 1500, 'PER_DAY', true, 20, CURRENT_TIMESTAMP(3)),
    ('extra_delivery_pickup', 'delivery-pickup', 'Delivery / pickup service', 'Final quote depends on location', 4000, 'ONE_TIME', true, 30, CURRENT_TIMESTAMP(3)),
    ('extra_additional_driver_daily', 'additional-driver-daily', 'Additional driver per driver', 'Add another authorised driver to the rental', 550, 'PER_DAY', true, 40, CURRENT_TIMESTAMP(3)),
    ('extra_refuelling_recharging', 'refuelling-recharging', 'Refuelling / recharging service', 'Return the car without refilling before drop-off', 1900, 'ONE_TIME', true, 50, CURRENT_TIMESTAMP(3)),
    ('extra_baby_seat_rear', 'baby-seat-rear', 'Baby Seat Rear (0-9 kg)', 'Rear-facing baby seat for infants', 1900, 'PER_DAY', true, 60, CURRENT_TIMESTAMP(3)),
    ('extra_baby_seat_forward', 'baby-seat-forward', 'Baby Seat Forward (9-18 kg)', 'Forward-facing baby seat for toddlers', 1900, 'PER_DAY', true, 70, CURRENT_TIMESTAMP(3)),
    ('extra_child_booster_seat', 'child-booster-seat', 'Child Booster Seat (18 kg +)', 'Booster seat for older children', 1900, 'PER_DAY', true, 80, CURRENT_TIMESTAMP(3)),
    ('extra_snow_pass', 'snow-pass', 'Snow Pass', 'Add snow travel cover for eligible bookings', 2500, 'PER_DAY', true, 90, CURRENT_TIMESTAMP(3));
