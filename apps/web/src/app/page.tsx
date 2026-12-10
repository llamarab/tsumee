import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import LegalLinks from "@/components/LegalLinks";
import PageContainer from "@/components/PageContainer";
import { Button } from "@/components/ui/button";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";

// トップページ。ログインしていない人に、どんなサイトかを伝えて、ログインへ案内する
// (このサイトは、ログインしないと使えない。サイドバーも出さない)。
// サーバーで HTML を作る(SSR)ので、検索エンジンも中身を読める。
// ログイン中の人は、いつもの /home へ移す
export const metadata: Metadata = {
  // layout の「〜 | サイト名」の形ではなく、サイト名だけにする
  title: { absolute: `${SITE_NAME} - 日常を気軽に記録するブログ` },
  description: SITE_DESCRIPTION,
};

export default async function TopPage() {
  const user = await getCurrentUser();
  if (user) {
    redirect("/home");
  }

  return (
    <>
      {/* 画面のまん中に、サイト名・説明・ボタンを置く */}
      <PageContainer
        size="wide"
        className="flex flex-1 flex-col items-center justify-center text-center"
      >
        {/* ロゴは丸文字の太字・橙(サイドバーと同じ) */}
        <h1 className="font-logo text-5xl/tight text-primary">{SITE_NAME}</h1>
        {/* キャッチコピーは大きめに、その下の説明は小さめにする */}
        <p className="mt-6 text-xl/relaxed">
          日常で起きたこと、思ったことを
          <br />
          気軽に記録しよう。
        </p>
        <p className="mt-4 text-sm/relaxed text-muted-foreground">
          グループを作って招待した人とだけ共有したり、
          <br />
          自分だけの非公開の記事を書いたりできます。
        </p>
        <Button asChild size="lg" className="mt-8 w-full max-w-xs">
          <Link href="/login">利用する</Link>
        </Button>
      </PageContainer>
      {/* 画面のいちばん下に、利用規約とプライバシーポリシー */}
      <LegalLinks />
    </>
  );
}
