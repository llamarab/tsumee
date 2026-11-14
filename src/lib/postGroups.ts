import { Prisma } from '@prisma/client';

// 投稿とグループの紐付けを解除する。groupIds を省略すると全グループから外す。
// 紐付けが0件になった投稿は、投稿者本人のみ閲覧できる非公開の投稿になる
export async function unlinkPostFromGroups(
  tx: Prisma.TransactionClient,
  postId: bigint,
  groupIds?: bigint[]
) {
  await tx.postGroup.deleteMany({
    where: { postId, ...(groupIds && { groupId: { in: groupIds } }) },
  });
}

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