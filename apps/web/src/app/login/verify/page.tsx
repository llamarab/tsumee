import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSafeNextPath } from "@/lib/nextPath";
import { loginStepPath } from "@/lib/loginFlow";
import { findPendingLogin } from "@/lib/pendingLogin";
import { getCurrentUser } from "@/lib/session";
import LoginStepMissing from "../LoginStepMissing";
import VerifyForm from "./VerifyForm";

export const metadata: Metadata = { title: "認証コードの入力" };

// メールアドレスでログイン(2つ目)。メールで届いた認証コードを入れる
export default async function VerifyLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const next = getSafeNextPath(params.next);

  const user = await getCurrentUser();
  if (user) {
    redirect(next ?? "/home");
  }

  const found = await findPendingLogin(params.token);
  if (!found) {
    return <LoginStepMissing title="認証コードの入力" next={next} />;
  }
  // コードの確認が済んでいる(再読み込みなど)なら、ユーザー名を決める画面へ
  if (found.pending.step === "username") {
    redirect(loginStepPath("/login/username", found.token, next));
  }

  return <VerifyForm token={found.token} email={found.pending.email} next={next} />;
}
