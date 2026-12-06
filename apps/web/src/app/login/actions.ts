"use server";

import { redirect } from "next/navigation";
import { api, apiError } from "@/lib/api";
import { loginStepPath } from "@/lib/loginFlow";
import { getSafeNextPath } from "@/lib/nextPath";

export type LoginState = {
  message: string;
};

// メールアドレスでログイン(1つ目)。認証コードをメールで送って、コード入力の画面へ
export async function sendLoginCode(
  _prevState: LoginState,
  formData: FormData,
): Promise<LoginState> {
  // フォームの値は書き換えられる可能性があるので、戻り先もここでチェックする
  const next = getSafeNextPath(formData.get("next"));

  // 入力のチェックとメールの送信は API が行う
  const res = await api("/auth/login/code", {
    method: "POST",
    body: { email: formData.get("email") },
  });
  if (!res.ok) {
    return { message: await apiError(res) };
  }

  const { token } = (await res.json()) as { token: string };
  redirect(loginStepPath("/login/verify", token, next));
}
