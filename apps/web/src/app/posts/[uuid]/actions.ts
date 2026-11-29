"use server";
import { unlinkPostFromGroups } from "@/lib/postGroups";

import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { redirect } from "next/navigation";
import { getAdminGroupsForPost } from "@/lib/permissions";
import { revalidatePath } from "next/cache";
import { parseOrThrow, postUuidSchema, removePostFromGroupsSchema } from "@noname/shared/validation";

// 投稿そのものの削除。投稿先のすべてのグループから消えるので、投稿者本人だけができる
export async function deletePost(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const { uuid } = parseOrThrow(postUuidSchema, { uuid: formData.get("uuid") });

  const post = await prisma.post.findUnique({ where: { uuid } });

  if (!post) {
    redirect("/home");
  }

  if (post.authorId !== user.id) {
    return { error: "投稿を削除できるのは投稿者だけです" };
  }

  await prisma.$transaction(async (tx) => {
    await unlinkPostFromGroups(tx, post.id);
    await tx.post.delete({ where: { uuid } });
  });

  revalidatePath("/", "layout");
  redirect("/home");
}

// 管理者が他人の投稿を、自分が管理者を務めるグループのうち選んだグループから外す。
// 投稿そのものは消さないので、外さなかったグループには残る。
// どのグループにも載らなくなった場合は、投稿者だけが見られる非公開の投稿になる
export async function removePostFromAdminGroups(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const { uuid, groupIds } = parseOrThrow(removePostFromGroupsSchema, {
    uuid: formData.get("uuid"),
    groupIds: formData.getAll("groupIds"),
  });

  const post = await prisma.post.findUnique({ where: { uuid } });

  if (!post) {
    redirect("/home");
  }

  // 自分の投稿は「公開範囲を変更」から外せるので、ここでは扱わない
  if (post.authorId === user.id) {
    return { error: "自分の投稿は「公開範囲を変更」から投稿先を変えてください" };
  }

  // 選んだグループだけから外す。選べるのは自分が管理者を務めるグループに限る
  if (groupIds.length === 0) {
    return { error: "外すグループを選んでください" };
  }

  const adminGroups = await getAdminGroupsForPost(user.id, post.id);
  const targetGroups = adminGroups.filter((g) => groupIds.includes(Number(g.id)));
  if (targetGroups.length !== groupIds.length) {
    return { error: "この投稿をグループから外す権限がありません" };
  }

  await prisma.$transaction(async (tx) => {
    await unlinkPostFromGroups(
      tx,
      post.id,
      targetGroups.map((g) => g.id)
    );
  });

  revalidatePath("/", "layout");
  // 外したグループのページへ戻る(投稿ページには見る権限がなくなっていることがあるため)
  redirect(`/groups/${targetGroups[0].id}`);
}
