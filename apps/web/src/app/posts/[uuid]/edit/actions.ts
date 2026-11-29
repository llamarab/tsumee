"use server";

import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { redirect, RedirectType } from "next/navigation";
import { firstError, updatePostSchema } from "@noname/shared/validation";

export type UpdatePostState = {
  message: string;
  // エラーで戻ったときに書き直した内容を消さないよう、送られた内容を返してフォームに入れ直す
  values?: { title: string; body: string };
  // 送信のたびに変わる値。フォームの key にして、戻した内容で作り直させる
  attempt?: number;
};

export async function updatePost(
  _prevState: UpdatePostState,
  formData: FormData
): Promise<UpdatePostState> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const rawTitle = formData.get("title");
  const rawBody = formData.get("body");

  // エラーのときに返す内容(入力は空白も含めてそのまま戻す)
  const fail = (message: string): UpdatePostState => ({
    message,
    values: {
      title: typeof rawTitle === "string" ? rawTitle : "",
      body: typeof rawBody === "string" ? rawBody : "",
    },
    attempt: (_prevState.attempt ?? 0) + 1,
  });

  const parsed = updatePostSchema.safeParse({
    uuid: formData.get("uuid"),
    title: rawTitle,
    body: rawBody,
  });
  if (!parsed.success) {
    return fail(firstError(parsed.error));
  }
  const { uuid, title, body } = parsed.data;

  const post = await prisma.post.findUnique({ where: { uuid } });

  if (!post || post.authorId !== user.id) {
    return fail("この投稿を編集する権限がありません");
  }

  await prisma.post.update({
    where: { uuid },
    data: { title, body },
  });

  revalidatePath("/", "layout");
  redirect(`/posts/${uuid}`, RedirectType.replace);
}