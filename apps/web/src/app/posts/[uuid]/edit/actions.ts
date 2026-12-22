"use server";

import { api, apiError } from "@/lib/api";
import { getCurrentUser } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { redirect, RedirectType } from "next/navigation";
import { parseParam, postUuidParam } from "@tsumee/shared/validation";
import { setFlash } from "@/lib/flash";

export type UpdatePostState = {
  message: string;
  // エラーで戻ったときに書き直した内容を消さないよう、送られた内容を返してフォームに入れ直す
  values?: { title: string; body: string };
  // 送信のたびに変わる値。フォームの key にして、戻した内容で作り直させる
  attempt?: number;
};

export async function updatePost(
  _prevState: UpdatePostState,
  formData: FormData,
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

  // uuid は URL に入れて API を呼ぶので、形を先に確かめておく
  const uuid = parseParam(postUuidParam, formData.get("uuid"));
  if (uuid === null) {
    return fail("入力内容が正しくありません");
  }

  // 入力のチェック、投稿者かの確認、保存は API が行う
  const res = await api(`/posts/${uuid}`, {
    method: "PATCH",
    body: { title: rawTitle, body: rawBody },
  });
  if (!res.ok) {
    return fail(await apiError(res));
  }

  revalidatePath("/", "layout");
  await setFlash("post-updated");
  redirect(`/posts/${uuid}`, RedirectType.replace);
}
