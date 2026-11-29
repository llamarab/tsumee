import { Prisma } from "@noname/db";

// あるユーザーの投稿と、指定したグループとの紐付けを解除する。
// グループから抜けた・除名されたときに使う。投稿本体は削除しない
export async function unlinkUserPostsFromGroup(
  tx: Prisma.TransactionClient,
  userId: bigint,
  groupId: number
) {
  await tx.postGroup.deleteMany({
    where: { groupId, post: { authorId: userId } },
  });
}