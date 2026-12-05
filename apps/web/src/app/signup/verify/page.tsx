import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { signupTokenSchema } from "@noname/shared/validation";
import PageContainer from "@/components/PageContainer";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { getSafeNextPath, withNext } from "@/lib/nextPath";
import { getCurrentUser } from "@/lib/session";
import VerifyForm from "./VerifyForm";

export const metadata: Metadata = { title: "認証コードの入力" };

// 登録の2つ目の画面。メールで届いた認証コードを入れる
export default async function VerifySignupPage({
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

  // 仮登録のメールアドレスを調べる(目印がおかしい・登録が終わった・やり直したなら、見つからない)
  const token = signupTokenSchema.safeParse(params.token);
  const res = token.success ? await api(`/auth/signup/${token.data}`) : null;
  if (!token.success || !res?.ok) {
    if (res && res.status !== 404) {
      throw new Error(`登録の手続きを取得できませんでした(${res.status})`);
    }
    return (
      <PageContainer size="narrow">
        <h1>認証コードの入力</h1>
        <p className="mb-4">
          登録の手続きが見つかりません。登録が済んでいるか、最初から登録し直した可能性があります。
        </p>
        <Button asChild>
          <Link href={withNext("/signup", next)}>新規登録へ</Link>
        </Button>
      </PageContainer>
    );
  }
  const { email } = (await res.json()) as { email: string };

  return <VerifyForm token={token.data} email={email} next={next} />;
}
