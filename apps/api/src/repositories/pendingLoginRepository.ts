import { prisma } from "@noname/db";
import type { Db, Id } from "./db";

// ログインの途中の手続き(pending_logins。メールアドレスの確認待ち・ユーザー名の入力待ち)の DB とのやり取り

/** 手続きを作る */
export async function createPendingLogin(
  data: {
    token: string;
    email: string;
    googleSub?: string | null;
    suggestedName?: string | null;
    codeHash?: string | null;
    expiresAt: Date;
    lastSentAt?: Date | null;
    verifiedAt?: Date | null;
  },
  db: Db = prisma,
): Promise<void> {
  await db.pendingLogin.create({ data });
}

/** 目印(トークン)で手続きを探す(なければ null) */
export function findPendingLoginByToken(token: string) {
  return prisma.pendingLogin.findUnique({ where: { token } });
}

/** そのメールアドレスの手続きを全部消す(やり直したとき・ログインが終わったとき) */
export async function deletePendingLoginsByEmail(email: string, db: Db = prisma): Promise<void> {
  await db.pendingLogin.deleteMany({ where: { email } });
}

/** 手続きを1つ消す */
export async function deletePendingLogin(id: Id, db: Db = prisma): Promise<void> {
  await db.pendingLogin.deleteMany({ where: { id } });
}

/** コードを間違えた回数を1つ増やす */
export async function incrementAttempts(id: Id): Promise<void> {
  await prisma.pendingLogin.update({ where: { id }, data: { attempts: { increment: 1 } } });
}

/** 新しいコードに差し替える(再送)。間違えた回数は0に戻す */
export async function replaceCode(
  id: Id,
  data: { codeHash: string; expiresAt: Date; lastSentAt: Date },
): Promise<void> {
  await prisma.pendingLogin.update({ where: { id }, data: { ...data, attempts: 0 } });
}

/** メールアドレスの確認が済んだことにする(初めての人。このあとユーザー名を決めてもらう) */
export async function markVerified(id: Id, data: { verifiedAt: Date; expiresAt: Date }) {
  await prisma.pendingLogin.update({ where: { id }, data: { ...data, codeHash: null } });
}
