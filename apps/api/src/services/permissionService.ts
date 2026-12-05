import * as membershipRepository from "../repositories/membershipRepository";
import type { Role } from "../repositories/membershipRepository";

// 「誰が何をできるか」のルールのうち、いくつかの Service で使うもの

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
  return membershipRepository.isMemberOfAny(
    userId,
    post.postGroups.map((pg) => pg.groupId),
  );
}

/** 選んだグループすべてに、ユーザーが参加しているか(投稿先を選ぶときのチェック) */
export async function isMemberOfAll(userId: bigint, groupIds: number[]): Promise<boolean> {
  if (groupIds.length === 0) return true;
  return (await membershipRepository.countJoinedGroups(userId, groupIds)) === groupIds.length;
}

/** メンバー情報から、管理者かどうか(作成者のメンバー情報の role も "admin") */
export function isAdmin(membership: { role: Role } | null): boolean {
  return membership?.role === "admin";
}
