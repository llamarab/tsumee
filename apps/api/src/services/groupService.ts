import { runInTransaction } from "../repositories/db";
import * as groupRepository from "../repositories/groupRepository";
import * as inviteRepository from "../repositories/inviteRepository";
import * as membershipRepository from "../repositories/membershipRepository";
import type { Role } from "../repositories/membershipRepository";
import * as postRepository from "../repositories/postRepository";
import { avatarVersion, deleteAvatarFile } from "./avatarService";
import { isAdmin } from "./permissionService";
import { listPosts, type PostPage } from "./postListService";

// グループの処理の中身(Service)。HTTP のことは知らない。
// うまくいかなかったときは { ok: false, reason } を返し、ステータスコードに変えるのは routes/groups.ts。
//
// 役割は3つ。作成者(グループを作った人)は管理者とは別の役割として扱う。
// 作成者のメンバー情報の role も "admin" なので、管理者ができる操作はすべて作成者もできる

/** グループを作る。作成者は管理者として参加する */
export async function createGroup(
  userId: bigint,
  input: { name: string; description: string | null },
): Promise<{ id: bigint }> {
  // グループ作成 + 作成者を管理者として参加させる、を1つのトランザクションにまとめる
  return runInTransaction(async (tx) => {
    const group = await groupRepository.createGroup({ ...input, createdBy: userId }, tx);
    await membershipRepository.addMember(group.id, userId, "admin", tx);
    return { id: group.id };
  });
}

/** グループの詳細(グループページ・編集ページで使う)。メンバーだけが見られる */
export async function getGroupDetail(groupId: number, userId: bigint) {
  const membership = await membershipRepository.findMembership(groupId, userId);
  const group = membership ? await groupRepository.findGroupWithInviteCode(groupId) : null;
  // メンバーでなければ、グループがあるかどうかも教えない
  if (!membership || !group) return { ok: false, reason: "not_found" } as const;

  const members = await membershipRepository.listMembers(groupId);
  const isOwner = group.createdBy === userId;

  // グループの削除は作成者だけ。削除の確認ダイアログに出す
  // 「このグループにしか載っていない投稿の数」(削除後は投稿者だけが見られる非公開の投稿になる)
  let soloPostsCount: number | null = null;
  if (isOwner) {
    const groupCounts = await postRepository.countGroupsOfPostsInGroup(groupId);
    soloPostsCount = groupCounts.filter((count) => count <= 1).length;
  }

  return {
    ok: true,
    group: {
      id: groupId,
      name: group.name,
      description: group.description,
      avatar: avatarVersion(group.avatarKey),
      myRole: membership.role,
      isOwner,
      inviteCode: group.inviteCode?.code ?? null,
      members: members.map((m) => ({
        userId: m.userId,
        username: m.user.username,
        role: m.role,
        isOwner: m.userId === group.createdBy,
        isMe: m.userId === userId,
      })),
      soloPostsCount,
    },
  } as const;
}

/** グループの名前・説明を変える(管理者だけ) */
export async function updateGroup(
  groupId: number,
  userId: bigint,
  input: { name: string; description: string | null },
): Promise<{ ok: true } | { ok: false; reason: "forbidden" }> {
  const membership = await membershipRepository.findMembership(groupId, userId);
  if (!isAdmin(membership)) return { ok: false, reason: "forbidden" };

  await groupRepository.updateGroup(groupId, input);
  return { ok: true };
}

/**
 * グループを消す(作成者だけ。管理者でも消せない)。
 * 投稿本体は消さず、このグループとの紐付けだけを外す。
 * 紐付けが0件になった投稿は、投稿者本人だけが見られる非公開の投稿として残る
 */
export async function deleteGroup(
  groupId: number,
  userId: bigint,
  confirmName: string | undefined,
): Promise<{ ok: true } | { ok: false; reason: "forbidden" | "name_mismatch" }> {
  const group = await groupRepository.findGroupById(groupId);
  if (!group || group.createdBy !== userId) return { ok: false, reason: "forbidden" };

  // 作成者以外のメンバーがいるときだけ、確認のためグループ名の入力を求める。
  // 画面側の表示に頼らず、ここでもメンバー数を数えて判定する
  const memberCount = await membershipRepository.countMembers(groupId);
  if (memberCount > 1 && confirmName !== group.name) {
    return { ok: false, reason: "name_mismatch" };
  }

  await runInTransaction(async (tx) => {
    await postRepository.unlinkAllPostsFromGroup(groupId, tx);
    await membershipRepository.removeAllMembers(groupId, tx);
    await inviteRepository.deleteInviteCodeOfGroup(groupId, tx);
    await groupRepository.deleteGroup(groupId, tx);
  });
  // アイコンの写真も消す(DB から消したあとに消す。失敗してもグループの削除は済んでいる)
  await deleteAvatarFile(group.avatarKey);
  return { ok: true };
}

/** グループを抜ける(作成者は抜けられない) */
export async function leaveGroup(
  groupId: number,
  userId: bigint,
): Promise<{ ok: true } | { ok: false; reason: "owner_cannot_leave" }> {
  const group = await groupRepository.findGroupById(groupId);
  // 作成者はグループを抜けられない(画面にもボタンを出していないが、直接送信された場合に備える)
  if (group && group.createdBy === userId) return { ok: false, reason: "owner_cannot_leave" };

  await runInTransaction(async (tx) => {
    // 抜けた本人の投稿とこのグループとの紐付けだけを外す。投稿本体は消さず、
    // 紐付けが0件になった投稿は、投稿者本人だけが見られる非公開の投稿として残る
    await postRepository.unlinkUserPostsFromGroup(userId, groupId, tx);
    await membershipRepository.removeMember(groupId, userId, tx);
  });
  return { ok: true };
}

/** メンバーを除名できなかった理由 */
export type RemoveMemberError = "forbidden" | "self" | "not_member" | "target_is_admin";

/** メンバーを除名する(管理者だけ。管理者や自分自身は除名できない) */
export async function removeMember(
  groupId: number,
  userId: bigint,
  targetUserId: bigint,
): Promise<{ ok: true } | { ok: false; reason: RemoveMemberError }> {
  const myMembership = await membershipRepository.findMembership(groupId, userId);
  if (!isAdmin(myMembership)) return { ok: false, reason: "forbidden" };
  if (targetUserId === userId) return { ok: false, reason: "self" };

  const target = await membershipRepository.findMembership(groupId, targetUserId);
  if (!target) return { ok: false, reason: "not_member" };
  if (isAdmin(target)) return { ok: false, reason: "target_is_admin" };

  await runInTransaction(async (tx) => {
    // 自分で抜けた時と同様、除名された人の投稿とこのグループとの紐付けだけを外す
    await postRepository.unlinkUserPostsFromGroup(targetUserId, groupId, tx);
    await membershipRepository.removeMember(groupId, targetUserId, tx);
  });
  return { ok: true };
}

/** 管理者を付けたり外したりできなかった理由 */
export type SetRoleError = "forbidden" | "self" | "not_member";

/** 管理者を付ける・外す(作成者だけ。作成者自身の権限は変えられない) */
export async function setMemberRole(
  groupId: number,
  userId: bigint,
  targetUserId: bigint,
  role: Role,
): Promise<{ ok: true } | { ok: false; reason: SetRoleError }> {
  const group = await groupRepository.findGroupById(groupId);
  if (!group || group.createdBy !== userId) return { ok: false, reason: "forbidden" };
  if (targetUserId === userId) return { ok: false, reason: "self" };

  if (!(await membershipRepository.isMember(groupId, targetUserId))) {
    return { ok: false, reason: "not_member" };
  }

  await membershipRepository.updateRole(groupId, targetUserId, role);
  return { ok: true };
}

/**
 * 招待コードを返す(まだ無ければ作る)。メンバーなら誰でもできる。
 * 招待コードは1グループにつき1つで、作り直しはしない(一度渡したリンクがずっと使える)
 */
export async function getInviteCode(
  groupId: number,
  userId: bigint,
): Promise<{ ok: true; code: string } | { ok: false; reason: "not_member" }> {
  if (!(await membershipRepository.isMember(groupId, userId))) {
    return { ok: false, reason: "not_member" };
  }
  return { ok: true, code: await inviteRepository.findOrCreateInviteCode(groupId, userId) };
}

/** グループの投稿一覧。メンバーだけが見られる。keyword があれば、タイトルか本文にその言葉が含まれる投稿だけにする */
export async function listGroupPosts(
  groupId: number,
  userId: bigint,
  query: { keyword?: string; date?: string; month?: string },
  page: PostPage,
) {
  // メンバーでなければ、グループがあるかどうかも教えない
  if (!(await membershipRepository.isMember(groupId, userId))) {
    return { ok: false, reason: "not_found" } as const;
  }
  return {
    ok: true,
    result: await listPosts(
      { groupId, keyword: query.keyword },
      { date: query.date, month: query.month },
      page,
    ),
  } as const;
}
