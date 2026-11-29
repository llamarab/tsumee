"use server";

import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { unlinkPostFromGroups } from "@/lib/postGroups";
import { revalidatePath } from "next/cache";
import { redirect, RedirectType } from "next/navigation";
import { firstError, updateVisibilitySchema } from "@noname/shared/validation";

export type UpdateVisibilityState = {
  message: string;
};

export async function updateVisibility(
  _prevState: UpdateVisibilityState,
  formData: FormData
): Promise<UpdateVisibilityState> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const parsed = updateVisibilitySchema.safeParse({
    uuid: formData.get("uuid"),
    groupIds: formData.getAll("groupIds"),
  });
  if (!parsed.success) {
    return { message: firstError(parsed.error) };
  }
  const { uuid, groupIds } = parsed.data;

  const post = await prisma.post.findUnique({
    where: { uuid },
    include: { postGroups: true },
  });

  if (!post || post.authorId !== user.id) {
    return { message: "この投稿の公開範囲を変更する権限がありません" };
  }

  const memberships = await prisma.groupMembership.findMany({
    where: { userId: user.id, groupId: { in: groupIds } },
  });

  if (memberships.length !== groupIds.length) {
    return { message: "選択したグループの中に、参加していないグループが含まれています" };
  }

  // 今の紐付けと選択内容の差分だけを追加・解除する。
  // 全て外した場合は紐付けが0件になり、投稿者本人のみ閲覧できる非公開の投稿になる
  const linkedGroupIds = post.postGroups.map((pg) => Number(pg.groupId));
  const toAdd = groupIds.filter((id) => !linkedGroupIds.includes(id));
  const toRemove = linkedGroupIds.filter((id) => !groupIds.includes(id));

  await prisma.$transaction(async (tx) => {
    await unlinkPostFromGroups(tx, post.id, toRemove.map(BigInt));
    await tx.postGroup.createMany({
      data: toAdd.map((groupId) => ({ postId: post.id, groupId })),
    });
  });

  revalidatePath("/", "layout");
  redirect(`/posts/${uuid}`, RedirectType.replace);
}
