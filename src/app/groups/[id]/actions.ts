"use server";

import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { unlinkUserPostsFromGroup } from "@/lib/postGroups";

export async function createInviteCode(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const groupId = Number(formData.get("groupId"));

  const membership = await prisma.groupMembership.findUnique({
    where: { groupId_userId: { groupId, userId: user.id } },
  });

  if (!membership || membership.role !== "admin") {
    throw new Error("権限がありません");
  }

  const code = crypto.randomBytes(8).toString("hex");

  // 招待コードは1グループにつき1つ。既にある場合はコードを作り直す(古いコードは使えなくなる)
  await prisma.inviteCode.upsert({
    where: { groupId },
    create: { groupId, code, createdBy: user.id },
    update: { code, createdBy: user.id, useCount: 0 },
  });

  revalidatePath(`/groups/${groupId}`);
}

export async function leaveGroup(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const groupId = Number(formData.get("groupId"));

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

  const groupId = Number(formData.get("groupId"));
  const targetUserId = BigInt(String(formData.get("userId") ?? "0"));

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

  const groupId = Number(formData.get("groupId"));
  const targetUserId = BigInt(String(formData.get("userId") ?? "0"));
  const role = String(formData.get("role") ?? "");

  if (role !== "admin" && role !== "member") {
    throw new Error("不正な操作です");
  }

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

  const groupId = Number(formData.get("groupId"));
  const confirmName = String(formData.get("confirmName") ?? "").trim();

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
// 投稿一覧の表示方法(リスト/カード)を、ログイン中のユーザーの設定として保存する
export async function setPostListView(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const view = formData.get("view");
  // 決まった値以外が送られてきたら何もしない
  if (view !== "list" && view !== "card") {
    return;
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { postListView: view },
  });

  // どのグループのページでも同じ設定を使うので、全体を更新する
  revalidatePath("/", "layout");
}
