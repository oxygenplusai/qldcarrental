UPDATE `OptionalExtra`
SET `isActive` = false,
    `updatedAt` = CURRENT_TIMESTAMP(3)
WHERE `slug` = 'refuelling-recharging'
  AND `isActive` = true;
