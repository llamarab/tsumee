import { prisma, type Prisma } from "@tsumee/db";
import type { Db, Id } from "./db";

// ユーザー(users)の DB とのやり取り

/** メールアドレスでユーザーを探す(なければ null) */
export function findUserByEmail(email: string, db: Db = prisma) {
  return db.user.findUnique({ where: { email } });
}

/** Google のアカウントの番号(sub)でユーザーを探す(なければ null) */
export function findUserByGoogleSub(googleSub: string) {
  return prisma.user.findUnique({ where: { googleSub } });
}

/** ユーザーを作る(Google でログインした人なら googleSub も入れる) */
export function createUser(
  data: { username: string; email: string; googleSub?: string | null },
  db: Db = prisma,
) {
  return db.user.create({ data });
}

/** Google のアカウントの番号(sub)を結び付ける(同じメールアドレスの人が、初めて Google でログインしたとき) */
export async function linkGoogleSub(userId: Id, googleSub: string): Promise<void> {
  await prisma.user.update({ where: { id: userId }, data: { googleSub } });
}

/** ユーザーの設定(投稿一覧の表示方法など)を変える */
export async function updateUserSettings(
  userId: Id,
  data: Pick<Prisma.UserUpdateInput, "postListView" | "confirmPrivatePost">,
): Promise<void> {
  await prisma.user.update({ where: { id: userId }, data });
}

/** ユーザー名を変える */
export async function updateUsername(userId: Id, username: string): Promise<void> {
  await prisma.user.update({ where: { id: userId }, data: { username } });
}

/** メールアドレスを変える */
export async function updateEmail(userId: Id, email: string, db: Db = prisma): Promise<void> {
  await db.user.update({ where: { id: userId }, data: { email } });
}

/** アイコンの写真の保存場所での名前を変える(null で外す) */
export async function updateAvatarKey(userId: Id, avatarKey: string | null): Promise<void> {
  await prisma.user.update({ where: { id: userId }, data: { avatarKey } });
}

/** ユーザーのアイコンの写真の保存場所での名前(ユーザーがいない・写真がなければ null) */
export async function findAvatarKey(userId: Id): Promise<string | null> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { avatarKey: true } });
  return user?.avatarKey ?? null;
}

/** ユーザーを消す(投稿・メンバー情報・セッションなどは、先に消しておく) */
export async function deleteUser(userId: Id, db: Db = prisma): Promise<void> {
  await db.user.delete({ where: { id: userId } });
}
