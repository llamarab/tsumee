"use server";

import { redirect } from "next/navigation";

export async function goToInviteCode(formData: FormData) {
  const code = String(formData.get("code") ?? "").trim();

  if (!code) {
    redirect("/home");
  }

  redirect(`/join/${encodeURIComponent(code)}`);
}