"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { api, apiError } from "@/lib/api";
import { SESSION_COOKIE_NAME } from "@/lib/session";
import { getSafeNextPath } from "@/lib/nextPath";

export type LoginState = {
  message: string;
};

export async function loginUser(
  _prevState: LoginState,
  formData: FormData
): Promise<LoginState> {
  // フォームの値は書き換えられる可能性があるので、戻り先もここでチェックする
  const next = getSafeNextPath(formData.get("next"));

  // 入力のチェック、パスワードの確認、セッションの作成は API が行う
  const res = await api("/auth/login", {
    method: "POST",
    body: {
      email: formData.get("email"),
      password: formData.get("password"),
    },
  });
  if (!res.ok) {
    return { message: await apiError(res) };
  }

  const { token, expiresAt } = (await res.json()) as { token: string; expiresAt: string };

  // ブラウザが話す相手は web だけなので、Cookie の保存は web が行う
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(expiresAt), // セッションの有効期限(API が決める)と同じにする
  });

  redirect(next ?? "/home");
}
