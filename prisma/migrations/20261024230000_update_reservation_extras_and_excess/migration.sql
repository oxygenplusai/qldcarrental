UPDATE `OptionalExtra`
SET `priceCents` = 990
WHERE `slug` = 'additional-driver';

UPDATE `OptionalExtra`
SET `isActive` = false
WHERE `slug` IN ('child-seat', 'additional-driver-daily', 'snow-pass');
