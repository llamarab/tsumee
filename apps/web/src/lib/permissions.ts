import { prisma } from "@/lib/prisma";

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
