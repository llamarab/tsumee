"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { api, apiError } from "@/lib/api";
import { SESSION_COOKIE_NAME } from "@/lib/constants";
import { setFlash } from "@/lib/flash";
import { LIMITS } from "@noname/shared/limits";

// 登録内容の変更(ユーザー名・メールアドレス)と、アカウントの削除のサーバーアクション。
// 入力のチェック、確認のユーザー名・認証コードの確認は API が行う

export type AccountFormState = {
  // 成功したら ok。message は成功の文(トーストに出す)か、エラーの文(フォームに出す)
  ok: boolean;
  message: string;
};

/** API を呼んで、結果をフォームの状態にする。成功したら success の文を返す */
async function call(
  path: string,
  method: "PATCH" | "PUT" | "POST" | "DELETE",
  body: unknown,
  success: string,
): Promise<AccountFormState> {
  const res = await api(path, { method, body });
  if (!res.ok) {
    return { ok: false, message: await apiError(res) };
  }
  // サイドバー(名前・メールアドレス)とこのページを新しい内容で表示し直す
  revalidatePath("/", "layout");
  return { ok: true, message: success };
}

/**
 * アイコンを写真にする。formData の avatar は、ブラウザで丸く切り取った画像。
 * 大きさと中身(画像か)は API でも確かめる
 */
export async function updateAvatar(formData: FormData): Promise<AccountFormState> {
  const file = formData.get("avatar");
  if (!(file instanceof Blob) || file.size === 0) {
    return { ok: false, message: "画像を選んでください" };
  }
  if (file.size > LIMITS.avatarUploadBytes) {
    return { ok: false, message: "画像が大きすぎます" };
  }
  const res = await api("/me/avatar", {
    method: "PUT",
    raw: { data: await file.arrayBuffer(), contentType: file.type || "application/octet-stream" },
  });
  if (!res.ok) {
    return { ok: false, message: await apiError(res) };
  }
  revalidatePath("/", "layout");
  return { ok: true, message: "アイコンを変更しました" };
}

/** アイコンの写真を外す(頭文字に戻す) */
export async function removeAvatar(): Promise<AccountFormState> {
  return call("/me/avatar", "DELETE", undefined, "アイコンの写真を外しました");
}

export async function updateUsername(
  _prev: AccountFormState,
  formData: FormData,
): Promise<AccountFormState> {
  return call(
    "/me/username",
    "PATCH",
    { username: formData.get("username") },
    "ユーザー名を変更しました",
  );
}

// メールアドレスの変更(1/2)。新しいアドレスに認証コードを送る
export async function requestEmailChange(
  _prev: AccountFormState,
  formData: FormData,
): Promise<AccountFormState> {
  return call(
    "/me/email-change",
    "POST",
    { email: formData.get("email") },
    "認証コードを送りました",
  );
}

// メールアドレスの変更(2/2)。認証コードが合っていたら変える
export async function verifyEmailChange(
  _prev: AccountFormState,
  formData: FormData,
): Promise<AccountFormState> {
  return call(
    "/me/email-change/verify",
    "POST",
    { code: formData.get("code") },
    "メールアドレスを変更しました",
  );
}

// useActionState から呼ぶ(前の状態は使わない)
export async function resendEmailChangeCode(): Promise<AccountFormState> {
  return call("/me/email-change/resend", "POST", undefined, "認証コードを送り直しました");
}

export async function cancelEmailChange(): Promise<void> {
  const res = await api("/me/email-change", { method: "DELETE" });
  if (!res.ok) {
    throw new Error(`メールアドレスの変更をやめられませんでした(${res.status})`);
  }
  revalidatePath("/account");
}

// アカウントの削除(確認ダイアログから呼ぶ)。消せたらログアウトの状態にして、トップへ
export async function deleteAccount(formData: FormData): Promise<{ error?: string }> {
  const res = await api("/me", { method: "DELETE", body: { username: formData.get("username") } });
  if (!res.ok) {
    return { error: await apiError(res) };
  }

  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
  await setFlash("account-deleted");
  redirect("/");
}
