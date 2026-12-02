"use server";

import { api, apiError } from "@/lib/api";
import { getCurrentUser } from "@/lib/session";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { setFlash } from "@/lib/flash";

export type CreatePostState = {
  message: string;
  // エラーで戻ったときに入力を消さないよう、送られた内容を返してフォームに入れ直す
  values?: { title: string; body: string; groupIds: string[] };
  // 送信のたびに変わる値。フォームの key にして、戻した内容で作り直させる
  attempt?: number;
};

export async function createPost(
  _prevState: CreatePostState,
  formData: FormData,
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

  // 入力のチェック、参加しているグループかの確認、保存は API が行う。
  // 投稿先を選ばなかった場合(groupIds が空)は、投稿者だけが見られる非公開の投稿になる
  const res = await api("/posts", {
    method: "POST",
    body: { title: rawTitle, body: rawBody, groupIds: rawGroupIds },
  });
  if (!res.ok) {
    return fail(await apiError(res));
  }
  const post = (await res.json()) as { uuid: string };

  revalidatePath("/", "layout");
  await setFlash("post-created");
  redirect(`/posts/${post.uuid}`);
}
