import { prisma, type MembershipRole } from "@noname/db";
import type { Db, Id, IdList } from "./db";

// グループのメンバー(group_memberships)の DB とのやり取り

/** グループでの役割。DB の ENUM('admin', 'member') と同じ */
export type Role = MembershipRole;

/** ユーザーのそのグループでのメンバー情報(メンバーでなければ null) */
export function findMembership(groupId: Id, userId: Id, db: Db = prisma) {
  return db.groupMembership.findUnique({ where: { groupId_userId: { groupId, userId } } });
}

/** ユーザーがそのグループのメンバーか */
export async function isMember(groupId: Id, userId: Id, db: Db = prisma): Promise<boolean> {
  return (await findMembership(groupId, userId, db)) !== null;
}

/** 渡したグループのうち、ユーザーが参加しているグループの数 */
export function countJoinedGroups(userId: Id, groupIds: IdList): Promise<number> {
  return prisma.groupMembership.count({ where: { userId, groupId: { in: groupIds } } });
}

/** 渡したグループのどれか1つにでも、ユーザーが参加しているか */
export async function isMemberOfAny(userId: Id, groupIds: IdList): Promise<boolean> {
  const membership = await prisma.groupMembership.findFirst({
    where: { userId, groupId: { in: groupIds } },
  });
  return membership !== null;
}

/** グループのメンバーの数 */
export function countMembers(groupId: Id): Promise<number> {
  return prisma.groupMembership.count({ where: { groupId } });
}

/** グループのメンバー(参加した順)。名前も一緒に */
export function listMembers(groupId: Id) {
  return prisma.groupMembership.findMany({
    where: { groupId },
    include: { user: { select: { username: true } } },
    orderBy: { id: "asc" },
  });
}

/** ユーザーが参加しているグループ(参加した順)。グループのメンバーの名前(参加した順)も一緒に */
export function listGroupsOfUser(userId: Id) {
  return prisma.groupMembership.findMany({
    where: { userId },
    include: {
      group: {
        select: {
          id: true,
          name: true,
          avatarKey: true,
          memberships: {
            select: { user: { select: { id: true, username: true, avatarKey: true } } },
            orderBy: { id: "asc" },
          },
        },
      },
    },
    orderBy: { id: "asc" },
  });
}

/** 2人が同じグループに入っているか */
export async function sharesGroup(userId: Id, otherUserId: Id): Promise<boolean> {
  const membership = await prisma.groupMembership.findFirst({
    where: { userId: otherUserId, group: { memberships: { some: { userId } } } },
    select: { id: true },
  });
  return membership !== null;
}

/** その投稿が載っているグループのうち、ユーザーが管理者を務めているグループ(id の小さい順) */
export async function listAdminGroupsForPost(userId: Id, postId: Id) {
  const memberships = await prisma.groupMembership.findMany({
    where: { userId, role: "admin", group: { postGroups: { some: { postId } } } },
    include: { group: { select: { id: true, name: true } } },
    orderBy: { groupId: "asc" },
  });
  return memberships.map((m) => m.group);
}

/** ユーザーをグループに加える */
export async function addMember(
  groupId: Id,
  userId: Id,
  role: Role,
  db: Db = prisma,
): Promise<void> {
  await db.groupMembership.create({ data: { groupId, userId, role } });
}

/** ユーザーのそのグループでの役割を変える */
export async function updateRole(groupId: Id, userId: Id, role: Role): Promise<void> {
  await prisma.groupMembership.update({
    where: { groupId_userId: { groupId, userId } },
    data: { role },
  });
}

/** ユーザーをグループから外す(メンバーでなくてもエラーにしない) */
export async function removeMember(groupId: Id, userId: Id, db: Db = prisma): Promise<void> {
  await db.groupMembership.deleteMany({ where: { groupId, userId } });
}

/** グループのメンバーを全員外す(グループを消すとき) */
export async function removeAllMembers(groupId: Id, db: Db = prisma): Promise<void> {
  await db.groupMembership.deleteMany({ where: { groupId } });
}

/** そのグループの、指定したユーザー以外の管理者のうち、一番早く参加した人の id(いなければ null) */
export async function findOtherAdminId(groupId: Id, excludeUserId: Id): Promise<bigint | null> {
  const membership = await prisma.groupMembership.findFirst({
    where: { groupId, role: "admin", userId: { not: excludeUserId } },
    select: { userId: true },
    orderBy: { id: "asc" },
  });
  return membership?.userId ?? null;
}

/** ユーザーを、参加しているすべてのグループから外す(アカウントを消すとき) */
export async function removeAllMembershipsOfUser(userId: Id, db: Db = prisma): Promise<void> {
  await db.groupMembership.deleteMany({ where: { userId } });
}
