-- 投稿一覧の表示方法(リスト/カード)をユーザーごとに保存する
-- AlterTable
ALTER TABLE `users` ADD COLUMN `post_list_view` ENUM('list', 'card') NOT NULL DEFAULT 'list';
