"use server";

import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

export type CreatePostState = {
  message: string;
};

export async function createPost(
  _prevState: CreatePostState,
  formData: FormData
): Promise<CreatePostState> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const groupIds = formData.getAll("groupIds").map(Number);
  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();

  if (groupIds.length === 0) {
    // 投稿先なしで書けるのは、どのグループにも参加していない人だけ(非公開の投稿になる)。
    // グループに参加している人は、これまでどおり投稿先を1つ以上選ぶ
    const membershipCount = await prisma.groupMembership.count({
      where: { userId: user.id },
    });
    if (membershipCount > 0) {
      return { message: "投稿先のグループを1つ以上選択してください" };
    }
  }

  if (!title || !body) {
    return { message: "タイトルと本文を入力してください" };
  }

  const memberships = await prisma.groupMembership.findMany({
    where: { userId: user.id, groupId: { in: groupIds } },
  });

  if (memberships.length !== groupIds.length) {
    return { message: "選択したグループの中に、参加していないグループが含まれています" };
  }

  const post = await prisma.$transaction(async (tx) => {
    const created = await tx.post.create({
      data: {
        uuid: crypto.randomUUID(),
        authorId: user.id,
        title,
        body,
      },
    });

    // 投稿先が無い(非公開の投稿)ときは、グループとの紐付けを作らない
    if (groupIds.length > 0) {
      await tx.postGroup.createMany({
        data: groupIds.map((groupId) => ({ postId: created.id, groupId })),
      });
    }

    return created;
  });

  revalidatePath("/", "layout");
  redirect(`/posts/${post.uuid}`);
}