"use server";

import { revalidatePath } from "next/cache";
import { redirect, RedirectType } from "next/navigation";
import { api, apiError } from "@/lib/api";
import { getCurrentUser } from "@/lib/session";
import { groupIdParam, parseParam } from "@noname/shared/validation";
import { setFlash } from "@/lib/flash";

export type UpdateGroupState = {
  message: string;
};

export async function updateGroup(
  _prevState: UpdateGroupState,
  formData: FormData,
): Promise<UpdateGroupState> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  // groupId は URL に入れて API を呼ぶので、形を先に確かめておく
  const groupId = parseParam(groupIdParam, formData.get("groupId"));
  if (groupId === null) {
    return { message: "入力内容が正しくありません" };
  }

  // 入力のチェック、管理者かの確認、保存は API が行う
  const res = await api(`/groups/${groupId}`, {
    method: "PATCH",
    body: { name: formData.get("name"), description: formData.get("description") },
  });
  if (!res.ok) {
    return { message: await apiError(res) };
  }

  revalidatePath("/", "layout");
  await setFlash("group-updated");
  redirect(`/groups/${groupId}`, RedirectType.replace);
}
