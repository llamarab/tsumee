-- 投稿先を選ばずに投稿するときの確認ダイアログを出すかを、ユーザーごとに保存する
-- AlterTable
ALTER TABLE `users` ADD COLUMN `confirm_private_post` BOOLEAN NOT NULL DEFAULT true;
