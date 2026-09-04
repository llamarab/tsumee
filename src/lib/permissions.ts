import { prisma } from "@/lib/prisma";

export async function canManagePost(
  userId: bigint,
  post: { authorId: bigint; groupId: bigint }
) {
  if (post.authorId === userId) {
    return true;
  }

  const membership = await prisma.groupMembership.findUnique({
    where: { groupId_userId: { groupId: post.groupId, userId } },
  });

  return membership?.role === "admin";
}