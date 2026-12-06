-- ログインを認証コード(メール)と Google にする。パスワードは使わない
-- - users: password_hash を消し、Google のアカウントの番号(google_sub)を足す
-- - pending_signups(仮登録)を、ログインの途中の手続き(pending_logins)に作り直す
-- AlterTable
ALTER TABLE `users` DROP COLUMN `password_hash`,
    ADD COLUMN `google_sub` VARCHAR(255) NULL;

-- DropTable
DROP TABLE `pending_signups`;

-- CreateTable
CREATE TABLE `pending_logins` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `token` VARCHAR(64) NOT NULL,
    `email` VARCHAR(255) NOT NULL,
    `google_sub` VARCHAR(255) NULL,
    `suggested_name` VARCHAR(50) NULL,
    `code_hash` VARCHAR(64) NULL,
    `attempts` INTEGER NOT NULL DEFAULT 0,
    `expires_at` DATETIME(3) NOT NULL,
    `last_sent_at` DATETIME(3) NULL,
    `verified_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `pending_logins_token_key`(`token`),
    INDEX `pending_logins_email_idx`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE UNIQUE INDEX `users_google_sub_key` ON `users`(`google_sub`);

