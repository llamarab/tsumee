import { prisma } from "@tsumee/db";
import type { Db, Id } from "./db";

// グループ(groups)の DB とのやり取り

/** グループを id で探す(なければ null) */
export function findGroupById(groupId: Id) {
  return prisma.groupTable.findUnique({ where: { id: groupId } });
}

/** グループを、招待コードと一緒に探す(なければ null) */
export function findGroupWithInviteCode(groupId: Id) {
  return prisma.groupTable.findUnique({
    where: { id: groupId },
    include: { inviteCode: { select: { code: true } } },
  });
}

/** グループを作る */
export function createGroup(
  data: { name: string; description: string | null; createdBy: Id },
  db: Db = prisma,
) {
  return db.groupTable.create({ data });
}

/** グループの名前・説明を変える */
export async function updateGroup(
  groupId: Id,
  data: { name: string; description: string | null },
): Promise<void> {
  await prisma.groupTable.update({ where: { id: groupId }, data });
}

/** グループのアイコンの写真の保存場所での名前を変える(null で外す) */
export async function updateGroupAvatarKey(groupId: Id, avatarKey: string | null): Promise<void> {
  await prisma.groupTable.update({ where: { id: groupId }, data: { avatarKey } });
}

/** グループを消す(メンバー・招待コード・投稿との紐付けは、先に消しておく) */
export async function deleteGroup(groupId: Id, db: Db = prisma): Promise<void> {
  await db.groupTable.delete({ where: { id: groupId } });
}

/** ユーザーが作成者のグループ(作った順) */
export function listGroupsCreatedBy(userId: Id) {
  return prisma.groupTable.findMany({
    where: { createdBy: userId },
    select: { id: true, name: true },
    orderBy: { id: "asc" },
  });
}

/** グループの作成者を変える(アカウントを消すとき、ほかの管理者に引き継ぐ) */
export async function transferOwnership(
  groupId: Id,
  newOwnerId: Id,
  db: Db = prisma,
): Promise<void> {
  await db.groupTable.update({ where: { id: groupId }, data: { createdBy: newOwnerId } });
}
