"use server";

import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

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

  await prisma.inviteCode.create({
    data: {
      groupId,
      code,
      createdBy: user.id,
    },
  });

  revalidatePath(`/groups/${groupId}`);
}

export async function leaveGroup(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const groupId = Number(formData.get("groupId"));

  await prisma.$transaction(async (tx) => {
    // グループ削除時と同様、抜けた本人の投稿とこのグループとの紐付けだけを解除する。
    // 紐付けが0件になった投稿は投稿者本人のみ閲覧できる非公開の投稿として残る
    const ownPosts = await tx.post.findMany({
      where: { authorId: user.id, postGroups: { some: { groupId } } },
      select: { id: true },
    });

    await tx.postGroup.deleteMany({
      where: { groupId, postId: { in: ownPosts.map((p) => p.id) } },
    });

    await tx.groupMembership.deleteMany({
      where: { groupId, userId: user.id },
    });
  });

  revalidatePath("/", "layout");
  redirect("/home");
}

export type DeleteGroupState = {
  error?: string;
};

export async function deleteGroup(
  prevState: DeleteGroupState,
  formData: FormData
): Promise<DeleteGroupState> {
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

  if (!membership || membership.role !== "admin") {
    throw new Error("権限がありません");
  }

  if (confirmName !== membership.group.name) {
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