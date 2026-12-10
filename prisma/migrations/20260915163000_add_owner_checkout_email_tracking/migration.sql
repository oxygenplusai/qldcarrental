ALTER TABLE `CheckoutSession`
    ADD COLUMN `ownerEmailStatus` ENUM('SENDING', 'SENT', 'FAILED') NULL,
    ADD COLUMN `ownerEmailSentAt` DATETIME(3) NULL,
    ADD COLUMN `ownerEmailRecipient` VARCHAR(254) NULL,
    ADD COLUMN `ownerEmailMessageId` VARCHAR(191) NULL,
    ADD COLUMN `ownerEmailError` VARCHAR(512) NULL,
    ADD COLUMN `ownerEmailLastAttemptAt` DATETIME(3) NULL;

CREATE INDEX `CheckoutSession_ownerEmailStatus_idx` ON `CheckoutSession`(`ownerEmailStatus`);
