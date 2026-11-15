"use server";

import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { redirect } from "next/navigation";
import { getSafeNextPath, withNext } from "@/lib/nextPath";

export type SignupState = {
  message: string;
};

export async function registerUser(
  _prevState: SignupState,
  formData: FormData
): Promise<SignupState> {
  const username = String(formData.get("username") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = getSafeNextPath(formData.get("next"));

  if (!username || !email || !password) {
    return { message: "すべての項目を入力してください" };
  }
  if (password.length < 8) {
    return { message: "パスワードは8文字以上にしてください" };
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return { message: "このメールアドレスは既に登録されています" };
  }

  const passwordHash = await hashPassword(password);

  await prisma.user.create({
    data: { username, email, passwordHash },
  });

  // 登録後はログイン画面へ。戻り先(next)もそのまま引き継ぐ
  redirect(withNext("/login", next));
}