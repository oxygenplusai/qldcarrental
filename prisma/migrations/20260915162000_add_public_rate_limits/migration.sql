CREATE TABLE `PublicRateLimit` (
    `id` VARCHAR(191) NOT NULL,
    `scope` VARCHAR(80) NOT NULL,
    `keyHash` CHAR(64) NOT NULL,
    `count` INTEGER NOT NULL DEFAULT 0,
    `resetAt` DATETIME(3) NOT NULL,
    `blockedUntil` DATETIME(3) NULL,
    `violations` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `PublicRateLimit_scope_keyHash_key`(`scope`, `keyHash`),
    INDEX `PublicRateLimit_scope_resetAt_idx`(`scope`, `resetAt`),
    INDEX `PublicRateLimit_blockedUntil_idx`(`blockedUntil`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
