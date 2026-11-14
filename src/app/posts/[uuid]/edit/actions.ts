"use server";

import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { redirect, RedirectType } from "next/navigation";

export type UpdatePostState = {
  message: string;
};

export async function updatePost(
  _prevState: UpdatePostState,
  formData: FormData
): Promise<UpdatePostState> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const uuid = String(formData.get("uuid") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();

  if (!title || !body) {
    return { message: "タイトルと本文を入力してください" };
  }

  const post = await prisma.post.findUnique({ where: { uuid } });

  if (!post || post.authorId !== user.id) {
    return { message: "この投稿を編集する権限がありません" };
  }

  await prisma.post.update({
    where: { uuid },
    data: { title, body },
  });

  revalidatePath("/", "layout");
  redirect(`/posts/${uuid}`, RedirectType.replace);
}