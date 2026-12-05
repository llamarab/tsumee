import type { Metadata } from "next";
import { redirect } from "next/navigation";
import PageContainer from "@/components/PageContainer";
import { api } from "@/lib/api";
import { getCurrentUser } from "@/lib/session";
import EmailForm from "../EmailForm";
import { emphasisText } from "@/lib/textStyles";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "メールアドレスの変更" };

// メールアドレスを変えるページ。アカウントのポップアップの「メールアドレスを変更」から開く
export default async function EmailChangePage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  // 変更の途中なら、認証コードの入力欄を出す
  const res = await api("/me/email-change");
  if (!res.ok) {
    throw new Error(`メールアドレスの変更の状態を取得できませんでした(${res.status})`);
  }
  const { newEmail } = (await res.json()) as { newEmail: string | null };

  return (
    <PageContainer size="narrow">
      <h1 className={cn("mb-4 text-xl/snug", emphasisText)}>メールアドレスの変更</h1>
      <EmailForm email={user.email} pendingEmail={newEmail} />
    </PageContainer>
  );
}
