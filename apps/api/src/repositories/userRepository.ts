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
