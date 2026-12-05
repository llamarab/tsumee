import { prisma } from "@noname/db";
import type { Db, Id } from "./db";

// ログインのセッション(sessions)の DB とのやり取り

/** セッションを作る(id がそのままトークンになる) */
export async function createSession(token: string, userId: Id, expiresAt: Date): Promise<void> {
  await prisma.session.create({ data: { id: token, userId, expiresAt } });
}

/** セッションを、持ち主のユーザーと一緒に探す(なければ null) */
export function findSessionWithUser(token: string) {
  return prisma.session.findUnique({ where: { id: token }, include: { user: true } });
}

/** セッションの持ち主のユーザーの id(なければ null) */
export async function findSessionOwnerId(token: string): Promise<bigint | null> {
  const session = await prisma.session.findUnique({
    where: { id: token },
    select: { userId: true },
  });
  return session?.userId ?? null;
}

/** セッションを消す(同時に消されていてもエラーにしない) */
export async function deleteSession(token: string): Promise<void> {
  await prisma.session.deleteMany({ where: { id: token } });
}

/** ユーザーのセッションのうち、指定したもの以外を消す(パスワードを変えたとき、ほかの端末をログアウトさせる) */
export async function deleteOtherSessions(userId: Id, keepToken: string): Promise<void> {
  await prisma.session.deleteMany({ where: { userId, id: { not: keepToken } } });
}

/** ユーザーのセッションを全部消す(アカウントを消すとき) */
export async function deleteAllSessionsOfUser(userId: Id, db: Db = prisma): Promise<void> {
  await db.session.deleteMany({ where: { userId } });
}
