"use server";

import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export type CreateGroupState = {
  message: string;
};

export async function createGroup(
  _prevState: CreateGroupState,
  formData: FormData
): Promise<CreateGroupState> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();

  if (!name) {
    return { message: "グループ名を入力してください" };
  }

  // グループ作成 + 作成者を管理者として参加させる、を1つのトランザクションにまとめる
  const group = await prisma.$transaction(async (tx) => {
    const group = await tx.groupTable.create({
      data: {
        name,
        description: description || null,
        createdBy: user.id,
      },
    });

    await tx.groupMembership.create({
      data: {
        groupId: group.id,
        userId: user.id,
        role: "admin",
      },
    });

    return group;
  });
  
  revalidatePath("/", "layout");
  // 作成したグループの詳細ページへ移動する
  redirect(`/groups/${group.id}`);
}
