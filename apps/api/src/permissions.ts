import { prisma } from "@noname/db";

/**
 * その投稿が載っているグループのうち、ユーザーが管理者を務めているグループを返す。
 * 管理者が他人の投稿に対してできるのは「自分のグループから外す」ことだけなので、
 * 外す対象のグループを決めるのに使う(投稿そのものの削除は投稿者本人だけ)。
 */
export async function getAdminGroupsForPost(userId: bigint, postId: bigint) {
  const memberships = await prisma.groupMembership.findMany({
    where: {
      userId,
      role: "admin",
      group: { postGroups: { some: { postId } } },
    },
    include: { group: { select: { id: true, name: true } } },
    orderBy: { groupId: "asc" },
  });
  return memberships.map((m) => m.group);
}

/**
 * ユーザーがその投稿を見られるか。
 * - どのグループにも載っていない(非公開の)投稿は、投稿者だけが見られる
 * - グループに載っている投稿は、そのどれかのグループのメンバーなら見られる
 */
export async function canViewPost(
  userId: bigint,
  post: { authorId: bigint; postGroups: { groupId: bigint }[] },
): Promise<boolean> {
  if (post.authorId === userId) return true;
  if (post.postGroups.length === 0) return false;

  const membership = await prisma.groupMembership.findFirst({
    where: { userId, groupId: { in: post.postGroups.map((pg) => pg.groupId) } },
  });
  return membership !== null;
}

/** 選んだグループすべてに、ユーザーが参加しているか(投稿先を選ぶときのチェック) */
export async function isMemberOfAll(userId: bigint, groupIds: number[]): Promise<boolean> {
  if (groupIds.length === 0) return true;
  const count = await prisma.groupMembership.count({
    where: { userId, groupId: { in: groupIds } },
  });
  return count === groupIds.length;
}
