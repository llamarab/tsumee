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