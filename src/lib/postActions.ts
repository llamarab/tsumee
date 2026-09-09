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

  const groupId = Number(formData.get("groupId"));
  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();

  if (!title || !body) {
    return { message: "タイトルと本文を入力してください" };
  }

  const membership = await prisma.groupMembership.findUnique({
    where: { groupId_userId: { groupId, userId: user.id } },
  });

  if (!membership) {
    return { message: "このグループのメンバーではありません" };
  }

  const post = await prisma.post.create({
    data: {
      uuid: crypto.randomUUID(),
      groupId,
      authorId: user.id,
      title,
      body,
    },
  });

  revalidatePath("/", "layout");
  redirect(`/posts/${post.uuid}`);
}