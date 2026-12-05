-- グループでの役割(role)を、ただの文字列から ENUM('admin', 'member') にする
-- AlterTable
ALTER TABLE `group_memberships` MODIFY `role` ENUM('admin', 'member') NOT NULL;

-- 自分の投稿一覧(作成者で絞って、新しい順に並べる)を速くする
-- CreateIndex
CREATE INDEX `posts_author_id_created_at_idx` ON `posts`(`author_id`, `created_at`);
