"use server";

import { api, apiError } from "@/lib/api";
import { getCurrentUser } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { setFlash } from "@/lib/flash";

export type CreateGroupState = {
  message: string;
};

export async function createGroup(
  _prevState: CreateGroupState,
  formData: FormData,
): Promise<CreateGroupState> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  // 入力のチェック、作成(作成者は管理者として参加する)は API が行う
  const res = await api("/groups", {
    method: "POST",
    body: { name: formData.get("name"), description: formData.get("description") },
  });
  if (!res.ok) {
    return { message: await apiError(res) };
  }
  const group = (await res.json()) as { id: number };

  revalidatePath("/", "layout");
  // 作成したグループの詳細ページへ移動する
  await setFlash("group-created");
  redirect(`/groups/${group.id}`);
}

// 招待コードで参加するときの入口。コードを受け取り、参加の確認ページ(/join/コード)へ移動する
export async function goToInviteCode(formData: FormData) {
  const code = String(formData.get("code") ?? "").trim();

  if (!code) {
    redirect("/home");
  }

  redirect(`/join/${encodeURIComponent(code)}`);
}
