ALTER TABLE `CheckoutSession`
  MODIFY `paymentOption` ENUM('FULL', 'DEPOSIT_15', 'DEPOSIT_25') NOT NULL;
