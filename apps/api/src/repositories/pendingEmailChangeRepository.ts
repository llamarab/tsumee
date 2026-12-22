import { prisma } from "@tsumee/db";
import type { Db, Id } from "./db";

// メールアドレスの変更待ち(pending_email_changes)の DB とのやり取り。1人1つまで

/** 変更待ちを作る。前の変更待ちがあれば上書きする(間違えた回数も0に戻す) */
export async function upsertPendingEmailChange(data: {
  userId: Id;
  newEmail: string;
  codeHash: string;
  expiresAt: Date;
  lastSentAt: Date;
}): Promise<void> {
  const { userId, ...rest } = data;
  await prisma.pendingEmailChange.upsert({
    where: { userId },
    create: { userId, ...rest },
    update: { ...rest, attempts: 0 },
  });
}

/** ユーザーの変更待ち(なければ null) */
export function findPendingEmailChange(userId: Id) {
  return prisma.pendingEmailChange.findUnique({ where: { userId } });
}

/** コードを間違えた回数を1つ増やす */
export async function incrementAttempts(userId: Id): Promise<void> {
  await prisma.pendingEmailChange.update({
    where: { userId },
    data: { attempts: { increment: 1 } },
  });
}

/** 新しいコードに差し替える(再送)。間違えた回数は0に戻す */
export async function replaceCode(
  userId: Id,
  data: { codeHash: string; expiresAt: Date; lastSentAt: Date },
): Promise<void> {
  await prisma.pendingEmailChange.update({ where: { userId }, data: { ...data, attempts: 0 } });
}

/** ユーザーの変更待ちを消す(変更が終わった・やめた・アカウントを消すとき) */
export async function deletePendingEmailChange(userId: Id, db: Db = prisma): Promise<void> {
  await db.pendingEmailChange.deleteMany({ where: { userId } });
}
