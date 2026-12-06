import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSafeNextPath } from "@/lib/nextPath";
import { loginStepPath } from "@/lib/loginFlow";
import { findPendingLogin } from "@/lib/pendingLogin";
import { getCurrentUser } from "@/lib/session";
import LoginStepMissing from "../LoginStepMissing";
import UsernameForm from "./UsernameForm";

export const metadata: Metadata = { title: "ユーザー名の登録" };

// 初めての人だけ(メールのコードか Google で、メールアドレスの確認が済んだあと)。ユーザー名を決める
export default async function ChooseUsernamePage({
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
    return <LoginStepMissing title="ユーザー名の登録" next={next} />;
  }
  // まだコードを確かめていなければ、コード入力の画面へ
  if (found.pending.step === "code") {
    redirect(loginStepPath("/login/verify", found.token, next));
  }

  return (
    <UsernameForm
      token={found.token}
      email={found.pending.email}
      suggestedName={found.pending.suggestedName}
      next={next}
    />
  );
}
