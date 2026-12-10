ALTER TABLE `CheckoutSession`
  ADD COLUMN `paidReservationKey` VARCHAR(191) NULL,
  ADD UNIQUE INDEX `CheckoutSession_paidReservationKey_key`(`paidReservationKey`);
