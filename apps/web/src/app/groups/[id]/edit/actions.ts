"use server";

import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { redirect, RedirectType } from "next/navigation";
import { firstError, updateGroupSchema } from "@noname/shared/validation";

export type UpdateGroupState = {
  message: string;
};

export async function updateGroup(
  _prevState: UpdateGroupState,
  formData: FormData
): Promise<UpdateGroupState> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const parsed = updateGroupSchema.safeParse({
    groupId: formData.get("groupId"),
    name: formData.get("name"),
    description: formData.get("description"),
  });
  if (!parsed.success) {
    return { message: firstError(parsed.error) };
  }
  const { groupId, name, description } = parsed.data;

  const membership = await prisma.groupMembership.findUnique({
    where: { groupId_userId: { groupId, userId: user.id } },
  });

  if (!membership || membership.role !== "admin") {
    return { message: "このグループを編集する権限がありません" };
  }

  await prisma.groupTable.update({
    where: { id: groupId },
    data: { name, description },
  });

  revalidatePath("/", "layout");
  redirect(`/groups/${groupId}`, RedirectType.replace);
}
