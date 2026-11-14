"use server";

import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { redirect, RedirectType } from "next/navigation";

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

  const groupId = Number(formData.get("groupId"));
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();

  if (!name) {
    return { message: "グループ名を入力してください" };
  }

  // DBのカラムが VarChar(50) のため、それを超える名前は保存できない
  if (name.length > 50) {
    return { message: "グループ名は50文字以内で入力してください" };
  }

  const membership = await prisma.groupMembership.findUnique({
    where: { groupId_userId: { groupId, userId: user.id } },
  });

  if (!membership || membership.role !== "admin") {
    return { message: "このグループを編集する権限がありません" };
  }

  await prisma.groupTable.update({
    where: { id: groupId },
    data: { name, description: description || null },
  });

  revalidatePath("/", "layout");
  redirect(`/groups/${groupId}`, RedirectType.replace);
}
