"use server";

import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { unlinkUserPostsFromGroup } from "@/lib/postGroups";
import {
  deleteGroupSchema,
  groupIdArgSchema,
  groupIdSchema,
  memberActionSchema,
  parseOrThrow,
  setAdminRoleSchema,
} from "@noname/shared/validation";

// 「招待」ボタン用。グループの招待コードを返し、まだ無ければ作る。
// 招待コードは1グループにつき1つで、作り直しはしない(一度渡したリンクがずっと使える)
export async function getOrCreateInviteCode(
  rawGroupId: number
): Promise<{ code?: string; error?: string }> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  // 引数の型(number)は TypeScript 上だけの約束で、実行時には何が来るかわからないのでチェックする
  const groupId = parseOrThrow(groupIdArgSchema, rawGroupId);

  const membership = await prisma.groupMembership.findUnique({
    where: { groupId_userId: { groupId, userId: user.id } },
  });

  // 招待はメンバーなら誰でもできる
  if (!membership) {
    return { error: "このグループのメンバーではありません" };
  }

  // 同時に押されても2つ作られないよう、upsert の update は空にして既存のコードをそのまま返す
  const invite = await prisma.inviteCode.upsert({
    where: { groupId },
    create: {
      groupId,
      code: crypto.randomBytes(8).toString("hex"),
      createdBy: user.id,
    },
    update: {},
  });

  return { code: invite.code };
}

export async function leaveGroup(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const { groupId } = parseOrThrow(groupIdSchema, {
    groupId: formData.get("groupId"),
  });

  const group = await prisma.groupTable.findUnique({ where: { id: groupId } });

  // 作成者はグループを抜けられない(画面にもボタンを出していないが、直接送信された場合に備える)
  if (group && group.createdBy === user.id) {
    throw new Error("グループの作成者はグループを抜けられません");
  }

  await prisma.$transaction(async (tx) => {
    // グループ削除時と同様、抜けた本人の投稿とこのグループとの紐付けだけを解除する。
    // 紐付けが0件になった投稿は投稿者本人のみ閲覧できる非公開の投稿として残る
    await unlinkUserPostsFromGroup(tx, user.id, groupId);

    await tx.groupMembership.deleteMany({
      where: { groupId, userId: user.id },
    });
  });

  revalidatePath("/", "layout");
  redirect("/home");
}

export async function removeMember(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const { groupId, userId: targetUserId } = parseOrThrow(memberActionSchema, {
    groupId: formData.get("groupId"),
    userId: formData.get("userId"),
  });

  const myMembership = await prisma.groupMembership.findUnique({
    where: { groupId_userId: { groupId, userId: user.id } },
  });

  if (!myMembership || myMembership.role !== "admin") {
    throw new Error("権限がありません");
  }

  if (targetUserId === user.id) {
    throw new Error("自分自身は除名できません");
  }

  const target = await prisma.groupMembership.findUnique({
    where: { groupId_userId: { groupId, userId: targetUserId } },
  });

  if (!target) {
    throw new Error("このメンバーはグループに参加していません");
  }

  if (target.role === "admin") {
    throw new Error("管理者は除名できません");
  }

  await prisma.$transaction(async (tx) => {
    // 自分で抜けた時と同様、除名された人の投稿とこのグループとの紐付けだけを解除する。
    // 紐付けが0件になった投稿は投稿者本人のみ閲覧できる非公開の投稿として残る
    await unlinkUserPostsFromGroup(tx, targetUserId, groupId);

    await tx.groupMembership.delete({
      where: { groupId_userId: { groupId, userId: targetUserId } },
    });
  });

  revalidatePath("/", "layout");
}

// 作成者がメンバーの管理者権限を付与・剥奪する。管理者同士ではこの操作はできない
export async function setAdminRole(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const { groupId, userId: targetUserId, role } = parseOrThrow(setAdminRoleSchema, {
    groupId: formData.get("groupId"),
    userId: formData.get("userId"),
    role: formData.get("role"),
  });

  const group = await prisma.groupTable.findUnique({ where: { id: groupId } });

  if (!group || group.createdBy !== user.id) {
    throw new Error("権限がありません");
  }

  // 作成者自身の権限は変更できない
  if (targetUserId === user.id) {
    throw new Error("自分自身の権限は変更できません");
  }

  const target = await prisma.groupMembership.findUnique({
    where: { groupId_userId: { groupId, userId: targetUserId } },
  });

  if (!target) {
    throw new Error("このメンバーはグループに参加していません");
  }

  await prisma.groupMembership.update({
    where: { groupId_userId: { groupId, userId: targetUserId } },
    data: { role },
  });

  revalidatePath(`/groups/${groupId}`);
}

export type DeleteGroupState = {
  error?: string;
};

export async function deleteGroup(formData: FormData): Promise<DeleteGroupState> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const { groupId, confirmName } = parseOrThrow(deleteGroupSchema, {
    groupId: formData.get("groupId"),
    // メンバーが作成者だけのときは入力欄が無く、null になる
    confirmName: formData.get("confirmName") ?? undefined,
  });

  const membership = await prisma.groupMembership.findUnique({
    where: { groupId_userId: { groupId, userId: user.id } },
    include: { group: true },
  });

  // グループの削除は作成者のみ可能(管理者でも削除はできない)
  if (!membership || membership.group.createdBy !== user.id) {
    throw new Error("権限がありません");
  }

  // 作成者以外のメンバーがいるときだけ、確認のためグループ名の入力を求める。
  // 画面側の表示に頼らず、ここでもメンバー数を数えて判定する
  const memberCount = await prisma.groupMembership.count({ where: { groupId } });
  if (memberCount > 1 && confirmName !== membership.group.name) {
    return { error: "グループ名が一致しません" };
  }

  await prisma.$transaction(async (tx) => {
    // 投稿本体は削除せず、このグループとの紐付けだけ解除する。
    // 紐付けが0件になった投稿は投稿者本人のみ閲覧できる非公開の投稿として残る
    await tx.postGroup.deleteMany({ where: { groupId } });
    await tx.groupMembership.deleteMany({ where: { groupId } });
    await tx.inviteCode.deleteMany({ where: { groupId } });
    await tx.groupTable.delete({ where: { id: groupId } });
  });

  revalidatePath("/", "layout");
  redirect("/home");
}