"use server";

import { redirect } from "next/navigation";
import { api, apiError } from "@/lib/api";
import { getSafeNextPath, withNext } from "@/lib/nextPath";
import { setFlash } from "@/lib/flash";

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

  // 登録後はログイン画面へ。戻り先(next)もそのまま引き継ぐ
  await setFlash("signed-up");
  redirect(withNext("/login", next));
}
