-- グループのアイコンの写真(S3 での名前)。写真がなければ null
-- AlterTable
ALTER TABLE `group_table` ADD COLUMN `avatar_key` VARCHAR(255) NULL;
