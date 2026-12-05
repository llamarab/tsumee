import { prisma, type Prisma } from "@noname/db";
import type { Db, Id } from "./db";

// ユーザー(users)の DB とのやり取り

/** メールアドレスでユーザーを探す(なければ null) */
export function findUserByEmail(email: string, db: Db = prisma) {
  return db.user.findUnique({ where: { email } });
}

/** ユーザーを作る(パスワードはハッシュにしてから渡す) */
export function createUser(
  data: { username: string; email: string; passwordHash: string },
  db: Db = prisma,
) {
  return db.user.create({ data });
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

/** パスワードを変える(ハッシュにしてから渡す) */
export async function updatePasswordHash(userId: Id, passwordHash: string): Promise<void> {
  await prisma.user.update({ where: { id: userId }, data: { passwordHash } });
}

/** メールアドレスを変える */
export async function updateEmail(userId: Id, email: string, db: Db = prisma): Promise<void> {
  await db.user.update({ where: { id: userId }, data: { email } });
}

/** ユーザーを消す(投稿・メンバー情報・セッションなどは、先に消しておく) */
export async function deleteUser(userId: Id, db: Db = prisma): Promise<void> {
  await db.user.delete({ where: { id: userId } });
}
