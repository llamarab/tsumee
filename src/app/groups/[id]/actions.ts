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

  await prisma.groupMembership.deleteMany({
    where: { groupId, userId: user.id },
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
    await tx.groupMembership.deleteMany({ where: { groupId } });
    await tx.inviteCode.deleteMany({ where: { groupId } });
    await tx.post.deleteMany({ where: { groupId } });
    await tx.groupTable.delete({ where: { id: groupId } });
  });

  revalidatePath("/", "layout");
  redirect("/home");
}