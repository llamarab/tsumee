import crypto from "node:crypto";
import { prisma } from "@noname/db";
import type { Db, Id } from "./db";

// 招待コードまわりの DB とのやり取り(Repository)。Prisma を触るのは repositories/ の中だけにする。
// ここには「どう読む・どう書くか」だけを置き、使えるかどうかなどのルールは Service に置く

/** 招待コードを、そのグループと一緒に探す(なければ null) */
export function findInviteByCode(code: string, db: Db = prisma) {
  return db.inviteCode.findUnique({ where: { code }, include: { group: true } });
}

/** 招待コードを使った回数を1増やす */
export async function incrementUseCount(inviteId: Id, db: Db = prisma): Promise<void> {
  await db.inviteCode.update({ where: { id: inviteId }, data: { useCount: { increment: 1 } } });
}

/**
 * グループの招待コードを返す(まだ無ければ作る)。
 * 同時に呼ばれても2つ作られないよう、upsert の update は空にして既存のコードをそのまま返す
 */
export async function findOrCreateInviteCode(groupId: Id, createdBy: Id): Promise<string> {
  const invite = await prisma.inviteCode.upsert({
    where: { groupId },
    create: { groupId, code: crypto.randomBytes(8).toString("hex"), createdBy },
    update: {},
  });
  return invite.code;
}

/** グループの招待コードを消す(グループを消すとき) */
export async function deleteInviteCodeOfGroup(groupId: Id, db: Db = prisma): Promise<void> {
  await db.inviteCode.deleteMany({ where: { groupId } });
}

/**
 * ユーザーが作った招待コードを消す(アカウントを消すとき)。
 * そのグループの招待コードは、次に誰かがコピーするときに作り直される
 */
export async function deleteInviteCodesCreatedBy(userId: Id, db: Db = prisma): Promise<void> {
  await db.inviteCode.deleteMany({ where: { createdBy: userId } });
}
