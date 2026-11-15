"use server";

import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/password";
import { generateSessionToken, SESSION_COOKIE_NAME } from "@/lib/session";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSafeNextPath } from "@/lib/nextPath";

export type LoginState = {
  message: string;
};

const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 30; // 30日間

export async function loginUser(
  _prevState: LoginState,
  formData: FormData
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  // フォームの値は書き換えられる可能性があるので、ここでも必ずチェックする
  const next = getSafeNextPath(formData.get("next"));

  if (!email || !password) {
    return { message: "メールアドレスとパスワードを入力してください" };
  }

  const user = await prisma.user.findUnique({ where: { email } });

  // ユーザーが存在しない場合も、パスワードが違う場合も同じメッセージにする
  // (区別できてしまうと「このメールアドレスは登録済み」と外部から探れてしまうため)
  const genericError: LoginState = {
    message: "メールアドレスまたはパスワードが間違っています",
  };

  if (!user) {
    return genericError;
  }

  const isValid = await verifyPassword(user.passwordHash, password);
  if (!isValid) {
    return genericError;
  }

  const token = generateSessionToken();
  const expiresAt = new Date(Date.now() + SESSION_DURATION_SECONDS * 1000);

  await prisma.session.create({
    data: { 
      id: token, 
      userId: user.id, 
      expiresAt,
    },
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DURATION_SECONDS,
  });

  redirect(next ?? "/home");
}