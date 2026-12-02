"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { api, apiError } from "@/lib/api";
import { getCurrentUser } from "@/lib/session";
import {
  groupIdArgSchema,
  groupIdParam,
  memberActionSchema,
  parseParam,
} from "@noname/shared/validation";
import { setFlash } from "@/lib/flash";

// グループの操作。権限のチェックと DB の更新は API が行う。
// 抜ける・除名・権限の変更・削除のダイアログ(useConfirm で開く確認ダイアログ)は、
// { error } を返すとダイアログの中にメッセージを表示する
type ActionResult = { error?: string };

const INVALID_OPERATION: ActionResult = { error: "不正な操作です" };

// 「招待」ボタン用。グループの招待コードを返し、まだ無ければ作る(メンバーなら誰でもできる)。
// 招待コードは1グループにつき1つで、作り直しはしない(一度渡したリンクがずっと使える)
export async function getOrCreateInviteCode(
  rawGroupId: number,
): Promise<{ code?: string; error?: string }> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  // 引数の型(number)は TypeScript 上だけの約束で、実行時には何が来るかわからないのでチェックする
  const parsed = groupIdArgSchema.safeParse(rawGroupId);
  if (!parsed.success) {
    return INVALID_OPERATION;
  }

  const res = await api(`/groups/${parsed.data}/invite-code`, { method: "POST" });
  if (!res.ok) {
    return { error: await apiError(res) };
  }
  return (await res.json()) as { code: string };
}

// グループを抜ける(作成者は抜けられない)。
// 抜けた本人の投稿は、このグループとの紐付けだけが外れる(どこにも載らなくなった投稿は非公開で残る)
export async function leaveGroup(formData: FormData): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const groupId = parseParam(groupIdParam, formData.get("groupId"));
  if (groupId === null) {
    return INVALID_OPERATION;
  }

  const res = await api(`/groups/${groupId}/members/me`, { method: "DELETE" });
  if (!res.ok) {
    return { error: await apiError(res) };
  }

  revalidatePath("/", "layout");
  await setFlash("group-left");
  redirect("/home");
}

// メンバーの除名(管理者だけ。管理者や自分自身は除名できない)
export async function removeMember(formData: FormData): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const parsed = memberActionSchema.safeParse({
    groupId: formData.get("groupId"),
    userId: formData.get("userId"),
  });
  if (!parsed.success) {
    return INVALID_OPERATION;
  }
  const { groupId, userId } = parsed.data;

  const res = await api(`/groups/${groupId}/members/${userId}`, { method: "DELETE" });
  if (!res.ok) {
    return { error: await apiError(res) };
  }

  revalidatePath("/", "layout");
  return {};
}

// 作成者がメンバーの管理者権限を付与・剥奪する。管理者同士ではこの操作はできない
export async function setAdminRole(formData: FormData): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const parsed = memberActionSchema.safeParse({
    groupId: formData.get("groupId"),
    userId: formData.get("userId"),
  });
  if (!parsed.success) {
    return INVALID_OPERATION;
  }
  const { groupId, userId } = parsed.data;

  // role("admin" / "member")のチェックは API が行う
  const res = await api(`/groups/${groupId}/members/${userId}`, {
    method: "PATCH",
    body: { role: formData.get("role") },
  });
  if (!res.ok) {
    return { error: await apiError(res) };
  }

  revalidatePath(`/groups/${groupId}`);
  return {};
}

// グループの削除(作成者だけ)。作成者以外のメンバーがいるときは、確認のためグループ名の入力が必要
export async function deleteGroup(formData: FormData): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const groupId = parseParam(groupIdParam, formData.get("groupId"));
  if (groupId === null) {
    return INVALID_OPERATION;
  }

  const res = await api(`/groups/${groupId}`, {
    method: "DELETE",
    // メンバーが作成者だけのときは入力欄が無いので、送らない
    body: { confirmName: formData.get("confirmName") ?? undefined },
  });
  if (!res.ok) {
    return { error: await apiError(res) };
  }

  revalidatePath("/", "layout");
  await setFlash("group-deleted");
  redirect("/home");
}
