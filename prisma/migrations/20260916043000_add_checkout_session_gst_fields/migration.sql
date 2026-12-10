ALTER TABLE `CheckoutSession`
  ADD COLUMN `subtotalExGstCents` INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN `gstRatePercent` INTEGER NOT NULL DEFAULT 10,
  ADD COLUMN `gstCents` INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN `totalIncGstCents` INTEGER NOT NULL DEFAULT 0;

UPDATE `CheckoutSession`
SET
  `subtotalExGstCents` = `grandTotalCents`,
  `gstCents` = 0,
  `totalIncGstCents` = `grandTotalCents`
WHERE `subtotalExGstCents` = 0
  AND `gstCents` = 0
  AND `totalIncGstCents` = 0;
