"use server";

import { redirect } from "next/navigation";
import { api, apiError } from "@/lib/api";
import { getSafeNextPath } from "@/lib/nextPath";

export type SignupState = {
  message: string;
};

export async function registerUser(
  _prevState: SignupState,
  formData: FormData,
): Promise<SignupState> {
  const next = getSafeNextPath(formData.get("next"));

  // 入力のチェック、メールアドレスの重複の確認、パスワードのハッシュ化は API が行う
  const res = await api("/auth/signup", {
    method: "POST",
    body: {
      username: formData.get("username"),
      email: formData.get("email"),
      password: formData.get("password"),
    },
  });
  if (!res.ok) {
    return { message: await apiError(res) };
  }

  // 認証コードをメールで送ったので、コード入力の画面へ。戻り先(next)もそのまま引き継ぐ
  const { token } = (await res.json()) as { token: string };
  redirect(verifyPath(token, next));
}

// コード入力の画面の URL(/signup/verify?token=…&next=…)
function verifyPath(token: string, next: string | null): string {
  const params = new URLSearchParams({ token });
  if (next) params.set("next", next);
  return `/signup/verify?${params.toString()}`;
}
