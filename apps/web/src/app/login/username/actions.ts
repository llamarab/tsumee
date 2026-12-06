"use server";

import { api, apiError } from "@/lib/api";
import { continueLogin, type LoginResponse } from "@/lib/loginFlow";
import { getSafeNextPath } from "@/lib/nextPath";

export type UsernameState = {
  message: string;
};

// ユーザー名を決める。ユーザーが作られてログインできたら、戻り先(なければ /home)へ
export async function chooseUsername(
  _prevState: UsernameState,
  formData: FormData,
): Promise<UsernameState> {
  const next = getSafeNextPath(formData.get("next"));

  // 入力のチェックと、ユーザーの作成は API が行う
  const res = await api("/auth/login/username", {
    method: "POST",
    body: { token: formData.get("token"), username: formData.get("username") },
  });
  if (!res.ok) {
    return { message: await apiError(res) };
  }
  return continueLogin((await res.json()) as LoginResponse, next);
}
