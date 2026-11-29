import crypto from "crypto";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE_NAME } from "@/lib/constants";

export { SESSION_COOKIE_NAME };

export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

// 現在のリクエストのCookieから、ログイン中のユーザーを取得する
export async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { id: token },
    include: { user: true },
  });

  if (!session) return null;

  if (session.expiresAt < new Date()) {
    // 期限切れのセッションは掃除しておく
    await prisma.session.delete({ where: { id: token } });
    return null;
  }

  return session.user;
}

