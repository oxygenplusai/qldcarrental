ALTER TABLE `CheckoutSession`
  ADD COLUMN `accessToken` VARCHAR(80) NULL,
  ADD UNIQUE INDEX `CheckoutSession_accessToken_key`(`accessToken`);
