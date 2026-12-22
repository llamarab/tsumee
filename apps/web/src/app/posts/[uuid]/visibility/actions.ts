"use server";

import { api, apiError } from "@/lib/api";
import { getCurrentUser } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { redirect, RedirectType } from "next/navigation";
import { parseParam, postUuidParam } from "@tsumee/shared/validation";
import { setFlash } from "@/lib/flash";

export type UpdateVisibilityState = {
  message: string;
};

export async function updateVisibility(
  _prevState: UpdateVisibilityState,
  formData: FormData,
): Promise<UpdateVisibilityState> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  // uuid は URL に入れて API を呼ぶので、形を先に確かめておく
  const uuid = parseParam(postUuidParam, formData.get("uuid"));
  if (uuid === null) {
    return { message: "入力内容が正しくありません" };
  }

  // 入力のチェック、投稿者かの確認、参加しているグループかの確認、保存は API が行う。
  // 全て外した場合は、投稿者本人のみ閲覧できる非公開の投稿になる
  const res = await api(`/posts/${uuid}/groups`, {
    method: "PUT",
    body: { groupIds: formData.getAll("groupIds") },
  });
  if (!res.ok) {
    return { message: await apiError(res) };
  }

  revalidatePath("/", "layout");
  await setFlash("post-visibility-updated");
  redirect(`/posts/${uuid}`, RedirectType.replace);
}
