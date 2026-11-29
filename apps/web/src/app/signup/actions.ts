"use server";

import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { redirect } from "next/navigation";
import { getSafeNextPath, withNext } from "@/lib/nextPath";
import { firstError, signupSchema } from "@noname/shared/validation";

export type SignupState = {
  message: string;
};

export async function registerUser(
  _prevState: SignupState,
  formData: FormData
): Promise<SignupState> {
  const next = getSafeNextPath(formData.get("next"));

  const parsed = signupSchema.safeParse({
    username: formData.get("username"),
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { message: firstError(parsed.error) };
  }
  const { username, email, password } = parsed.data;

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