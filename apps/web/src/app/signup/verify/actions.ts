"use server";

import { redirect } from "next/navigation";
import { api, apiError } from "@/lib/api";
import { getSafeNextPath, withNext } from "@/lib/nextPath";
import { setFlash } from "@/lib/flash";

export type VerifyState = {
  // エラーの文(コードが違う・期限切れなど)
  message: string;
};

export type ResendState = {
  // 送り直せたら ok、だめならエラーの文
  ok: boolean;
  message: string;
};

// 認証コードを確かめる。合っていたらユーザーが作られるので、ログイン画面へ移る
export async function verifySignupCode(
  _prevState: VerifyState,
  formData: FormData,
): Promise<VerifyState> {
  const next = getSafeNextPath(formData.get("next"));

  // コードの形のチェック、合っているかの確認、間違えた回数の上限は API が行う
  const res = await api("/auth/signup/verify", {
    method: "POST",
    body: { token: formData.get("token"), code: formData.get("code") },
  });
  if (!res.ok) {
    return { message: await apiError(res) };
  }

  // 登録後はログイン画面へ(今までと同じ)。戻り先(next)もそのまま引き継ぐ
  await setFlash("signed-up");
  redirect(withNext("/login", next));
}

// 認証コードを送り直す
export async function resendSignupCode(
  _prevState: ResendState,
  formData: FormData,
): Promise<ResendState> {
  const res = await api("/auth/signup/resend", {
    method: "POST",
    body: { token: formData.get("token") },
  });
  if (!res.ok) {
    return { ok: false, message: await apiError(res) };
  }
  return { ok: true, message: "認証コードを送り直しました" };
}
