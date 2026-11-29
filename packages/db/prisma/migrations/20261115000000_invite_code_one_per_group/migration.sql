-- グループごとに最新(idが最大)の招待コード1件だけを残し、古いものを削除する
DELETE ic FROM `invite_codes` ic
JOIN `invite_codes` newer
  ON newer.`group_id` = ic.`group_id` AND newer.`id` > ic.`id`;

-- CreateIndex
CREATE UNIQUE INDEX `invite_codes_group_id_key` ON `invite_codes`(`group_id`);
