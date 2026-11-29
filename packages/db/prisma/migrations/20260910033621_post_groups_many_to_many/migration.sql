/*
  Warnings:

  - You are about to drop the column `group_id` on the `posts` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE `posts` DROP FOREIGN KEY `posts_group_id_fkey`;

-- DropIndex
DROP INDEX `posts_group_id_fkey` ON `posts`;

-- AlterTable
ALTER TABLE `posts` DROP COLUMN `group_id`;

-- CreateTable
CREATE TABLE `post_groups` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `post_id` BIGINT NOT NULL,
    `group_id` BIGINT NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `post_groups_post_id_group_id_key`(`post_id`, `group_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `post_groups` ADD CONSTRAINT `post_groups_post_id_fkey` FOREIGN KEY (`post_id`) REFERENCES `posts`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `post_groups` ADD CONSTRAINT `post_groups_group_id_fkey` FOREIGN KEY (`group_id`) REFERENCES `group_table`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
