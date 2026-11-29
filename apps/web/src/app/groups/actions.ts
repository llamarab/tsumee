"use server";

import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createGroupSchema, firstError } from "@noname/shared/validation";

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

  const parsed = createGroupSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description"),
  });
  if (!parsed.success) {
    return { message: firstError(parsed.error) };
  }
  const { name, description } = parsed.data;

  // グループ作成 + 作成者を管理者として参加させる、を1つのトランザクションにまとめる
  const group = await prisma.$transaction(async (tx) => {
    const group = await tx.groupTable.create({
      data: {
        name,
        description,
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

// 招待コードで参加するときの入口。コードを受け取り、参加の確認ページ(/join/コード)へ移動する
export async function goToInviteCode(formData: FormData) {
  const code = String(formData.get("code") ?? "").trim();

  if (!code) {
    redirect("/home");
  }

  redirect(`/join/${encodeURIComponent(code)}`);
}
