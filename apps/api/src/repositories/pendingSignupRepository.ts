import { prisma } from "@noname/db";
import type { Db, Id } from "./db";

// 仮登録(pending_signups。メールアドレスの確認待ち)の DB とのやり取り

/** 仮登録を作る */
export async function createPendingSignup(
  data: {
    token: string;
    username: string;
    email: string;
    passwordHash: string;
    codeHash: string;
    expiresAt: Date;
    lastSentAt: Date;
  },
  db: Db = prisma,
): Promise<void> {
  await db.pendingSignup.create({ data });
}

/** 目印(トークン)で仮登録を探す(なければ null) */
export function findPendingSignupByToken(token: string) {
  return prisma.pendingSignup.findUnique({ where: { token } });
}

/** そのメールアドレスの仮登録を全部消す(登録し直したとき・本登録が終わったとき) */
export async function deletePendingSignupsByEmail(email: string, db: Db = prisma): Promise<void> {
  await db.pendingSignup.deleteMany({ where: { email } });
}

/** 仮登録を1つ消す */
export async function deletePendingSignup(id: Id, db: Db = prisma): Promise<void> {
  await db.pendingSignup.deleteMany({ where: { id } });
}

/** コードを間違えた回数を1つ増やす */
export async function incrementAttempts(id: Id): Promise<void> {
  await prisma.pendingSignup.update({ where: { id }, data: { attempts: { increment: 1 } } });
}

/** 新しいコードに差し替える(再送)。間違えた回数は0に戻す */
export async function replaceCode(
  id: Id,
  data: { codeHash: string; expiresAt: Date; lastSentAt: Date },
): Promise<void> {
  await prisma.pendingSignup.update({ where: { id }, data: { ...data, attempts: 0 } });
}
