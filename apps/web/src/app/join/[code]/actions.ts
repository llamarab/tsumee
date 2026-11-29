"use server";

import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { withNext } from "@/lib/nextPath";
import { joinGroupSchema, parseOrThrow } from "@noname/shared/validation";

export async function joinGroup(formData: FormData) {
  const { code } = parseOrThrow(joinGroupSchema, { code: formData.get("code") });

  const user = await getCurrentUser();
  if (!user) {
    redirect(withNext("/login", `/join/${encodeURIComponent(code)}`));
  }

  const invite = await prisma.inviteCode.findUnique({ where: { code } });

  if (!invite) {
    throw new Error("無効な招待コードです");
  }

  if (invite.expiresAt && invite.expiresAt < new Date()) {
    throw new Error("この招待コードは有効期限が切れています");
  }

  if (invite.maxUses !== null && invite.useCount >= invite.maxUses) {
    throw new Error("この招待コードは使用回数の上限に達しています");
  }

  await prisma.$transaction(async (tx) => {
    const existing = await tx.groupMembership.findUnique({
      where: { groupId_userId: { groupId: invite.groupId, userId: user.id } },
    });

    if (!existing) {
      await tx.groupMembership.create({
        data: {
          groupId: invite.groupId,
          userId: user.id,
          role: "member",
        },
      });

      await tx.inviteCode.update({
        where: { id: invite.id },
        data: { useCount: { increment: 1 } },
      });
    }
  });

  revalidatePath("/", "layout");
  redirect(`/groups/${invite.groupId}`);
}