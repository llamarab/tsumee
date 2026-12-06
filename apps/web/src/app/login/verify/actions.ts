"use server";

import { api, apiError } from "@/lib/api";
import { continueLogin, type LoginResponse } from "@/lib/loginFlow";
import { getSafeNextPath } from "@/lib/nextPath";

export type VerifyState = {
  // エラーの文(コードが違う・期限切れなど)
  message: string;
};

export type ResendState = {
  // 送り直せたら ok、だめならエラーの文
  ok: boolean;
  message: string;
};

// 認証コードを確かめる。登録済みの人はログインして戻り先へ、初めての人はユーザー名を決める画面へ
export async function verifyLoginCode(
  _prevState: VerifyState,
  formData: FormData,
): Promise<VerifyState> {
  const next = getSafeNextPath(formData.get("next"));

  // コードの形のチェック、合っているかの確認、間違えた回数の上限は API が行う
  const res = await api("/auth/login/verify", {
    method: "POST",
    body: { token: formData.get("token"), code: formData.get("code") },
  });
  if (!res.ok) {
    return { message: await apiError(res) };
  }
  return continueLogin((await res.json()) as LoginResponse, next);
}

// 認証コードを送り直す
export async function resendLoginCode(
  _prevState: ResendState,
  formData: FormData,
): Promise<ResendState> {
  const res = await api("/auth/login/resend", {
    method: "POST",
    body: { token: formData.get("token") },
  });
  if (!res.ok) {
    return { ok: false, message: await apiError(res) };
  }
  return { ok: true, message: "認証コードを送り直しました" };
}
