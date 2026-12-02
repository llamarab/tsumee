"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { api, apiError } from "@/lib/api";
import { getCurrentUser } from "@/lib/session";
import { withNext } from "@/lib/nextPath";
import { inviteCodeParam, parseParam } from "@noname/shared/validation";
import { setFlash } from "@/lib/flash";

export async function joinGroup(formData: FormData) {
  // 招待コードは URL に入れて API を呼ぶので、形を先に確かめておく
  const code = parseParam(inviteCodeParam, formData.get("code"));
  if (code === null) {
    throw new Error("不正な操作です");
  }

  const user = await getCurrentUser();
  if (!user) {
    redirect(withNext("/login", `/join/${encodeURIComponent(code)}`));
  }

  // 招待コードが使えるかの確認と、参加は API が行う(もう参加していれば何もしない)
  const res = await api(`/invites/${code}/join`, { method: "POST" });
  if (!res.ok) {
    // 参加ページで先に確かめているので、ふつうはここに来ない
    throw new Error(await apiError(res));
  }
  const { groupId } = (await res.json()) as { groupId: number };

  revalidatePath("/", "layout");
  await setFlash("group-joined");
  redirect(`/groups/${groupId}`);
}
