import { prisma } from "@/lib/prisma";

export async function canManagePost(
  userId: bigint,
  post: { id: bigint; authorId: bigint }
) {
  if (post.authorId === userId) {
    return true;
  }

  const adminMembership = await prisma.groupMembership.findFirst({
    where: {
      userId,
      role: "admin",
      group: { postGroups: { some: { postId: post.id } } },
    },
  });

  return adminMembership !== null;
}
