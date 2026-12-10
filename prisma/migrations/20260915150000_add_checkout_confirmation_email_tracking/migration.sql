ALTER TABLE `CheckoutSession`
  ADD COLUMN `confirmationEmailStatus` ENUM('SENDING', 'SENT', 'FAILED') NULL,
  ADD COLUMN `confirmationEmailSentAt` DATETIME(3) NULL,
  ADD COLUMN `confirmationEmailRecipient` VARCHAR(254) NULL,
  ADD COLUMN `confirmationEmailMessageId` VARCHAR(191) NULL,
  ADD COLUMN `confirmationEmailError` VARCHAR(512) NULL,
  ADD COLUMN `confirmationEmailLastAttemptAt` DATETIME(3) NULL;

CREATE INDEX `CheckoutSession_confirmationEmailStatus_idx` ON `CheckoutSession`(`confirmationEmailStatus`);
