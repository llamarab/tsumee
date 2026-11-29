"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { api } from "@/lib/api";
import { SESSION_COOKIE_NAME } from "@/lib/constants";

export async function logoutAction() {
  // セッションを DB から消すのは API の役目(Cookie は api() が転送する)
  await api("/auth/logout", { method: "POST" });

  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);

  redirect("/login");
}
