"use server";
import { unlinkPostFromGroups } from "@/lib/postGroups";

import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { redirect } from "next/navigation";
import { canManagePost } from "@/lib/permissions";
import { revalidatePath } from "next/cache";

export async function deletePost(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const uuid = String(formData.get("uuid") ?? "");

  const post = await prisma.post.findUnique({ where: { uuid } });

  if (!post) {
    redirect("/home");
  }

  const allowed = await canManagePost(user.id, post);
  if (!allowed) {
    throw new Error("この投稿を削除する権限がありません");
  }

   await prisma.$transaction(async (tx) => {
    await unlinkPostFromGroups(tx, post.id);
    await tx.post.delete({ where: { uuid } });
  });

  revalidatePath("/", "layout");
  redirect("/home");
}


export async function makePostPrivate(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const uuid = String(formData.get("uuid") ?? "");

  const post = await prisma.post.findUnique({ where: { uuid } });

  if (!post) {
    redirect("/home");
  }

  if (post.authorId !== user.id) {
    throw new Error("この投稿を非公開にする権限がありません");
  }

  await unlinkPostFromGroups(prisma, post.id);

  revalidatePath("/", "layout");
  redirect(`/posts/${uuid}`);
}
