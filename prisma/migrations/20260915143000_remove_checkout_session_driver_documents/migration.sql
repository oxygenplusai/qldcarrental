SET @drop_driver_documents_column = IF(
  (
    SELECT COUNT(*)
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'CheckoutSession'
      AND COLUMN_NAME = 'driverDocuments'
  ) > 0,
  'ALTER TABLE `CheckoutSession` DROP COLUMN `driverDocuments`',
  'SELECT 1'
);

PREPARE drop_driver_documents_column_statement FROM @drop_driver_documents_column;
EXECUTE drop_driver_documents_column_statement;
DEALLOCATE PREPARE drop_driver_documents_column_statement;
