-- ユーザーのアイコンの写真(S3 での名前)。写真がなければ null
-- AlterTable
ALTER TABLE `users` ADD COLUMN `avatar_key` VARCHAR(255) NULL;
