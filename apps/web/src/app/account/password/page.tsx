import type { Metadata } from "next";
import PageContainer from "@/components/PageContainer";
import PasswordForm from "../PasswordForm";
import { emphasisText } from "@/lib/textStyles";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "パスワードの変更" };

// パスワードを変えるページ。アカウントのポップアップの「パスワードを変更」から開く
// (ログインしていなければ、ルートガード(proxy.ts)がログイン画面に移す)
export default function PasswordChangePage() {
  return (
    <PageContainer size="narrow">
      <h1 className={cn("mb-4 text-xl/snug", emphasisText)}>パスワードの変更</h1>
      <PasswordForm />
    </PageContainer>
  );
}
