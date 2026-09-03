"use server";
import { SESSION_COOKIE_NAME } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export async function logoutUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (token) {
    // 該当セッションが既に無くてもエラーにならないよう deleteMany を使用
    await prisma.session.deleteMany({ where: { id: token } });
  }

  cookieStore.delete(SESSION_COOKIE_NAME);
  redirect("/login");
}