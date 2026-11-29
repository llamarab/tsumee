"use server";

import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createPostSchema, firstError } from "@noname/shared/validation";

export type CreatePostState = {
  message: string;
  // エラーで戻ったときに入力を消さないよう、送られた内容を返してフォームに入れ直す
  values?: { title: string; body: string; groupIds: string[] };
  // 送信のたびに変わる値。フォームの key にして、戻した内容で作り直させる
  attempt?: number;
};

export async function createPost(
  _prevState: CreatePostState,
  formData: FormData
): Promise<CreatePostState> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const rawTitle = formData.get("title");
  const rawBody = formData.get("body");
  const rawGroupIds = formData.getAll("groupIds");

  // エラーのときに返す内容(入力は空白も含めてそのまま戻す)
  const fail = (message: string): CreatePostState => ({
    message,
    values: {
      title: typeof rawTitle === "string" ? rawTitle : "",
      body: typeof rawBody === "string" ? rawBody : "",
      groupIds: rawGroupIds.map(String),
    },
    attempt: (_prevState.attempt ?? 0) + 1,
  });

  const parsed = createPostSchema.safeParse({
    title: rawTitle,
    body: rawBody,
    groupIds: rawGroupIds,
  });
  if (!parsed.success) {
    return fail(firstError(parsed.error));
  }
  // 投稿先を選ばなかった場合(groupIds が空)は、投稿者だけが見られる非公開の投稿になる
  const { title, body, groupIds } = parsed.data;

  const memberships = await prisma.groupMembership.findMany({
    where: { userId: user.id, groupId: { in: groupIds } },
  });

  if (memberships.length !== groupIds.length) {
    return fail("選択したグループの中に、参加していないグループが含まれています");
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