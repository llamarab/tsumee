"use client"; // エラー画面(エラーバウンダリ)はクライアントコンポーネントにする決まり

import { pageTitleText } from "@/lib/textStyles";
import { useEffect } from "react";
import Link from "next/link";
import PageContainer from "@/components/PageContainer";
import { Button } from "@/components/ui/button";
import { SITE_NAME } from "@/lib/site";

// ページを表示している途中で、予想していないエラーが起きたときの画面。
// レイアウトの中に出るので、サイドバーはそのまま使える。
// サイドバー(レイアウト)そのもののエラーは、global-error.tsx が受け持つ
export default function ErrorPage({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    // ブラウザの開発者ツールで中身を見られるようにする
    console.error(error);
  }, [error]);

  return (
    <PageContainer size="narrow" className="text-center">
      {/* クライアントコンポーネントでは metadata を使えないので、<title> で付ける */}
      <title>{`エラー | ${SITE_NAME}`}</title>
      <h1 className={pageTitleText}>問題が発生しました</h1>
      <p className="mt-3 text-sm text-muted-foreground">時間をおいて、もう一度お試しください。</p>
      <div className="mt-6 flex justify-center gap-3">
        {/* データを取り直してから、表示し直す */}
        <Button onClick={() => retry()}>もう一度試す</Button>
        <Button asChild variant="outline">
          <Link href="/">トップへ戻る</Link>
        </Button>
      </div>
      {/* サーバーで起きたエラーの番号。本番ではエラーの中身が送られないので、サーバーのログと照らし合わせるのに使う */}
      {error.digest && (
        <p className="mt-6 text-xs text-muted-foreground">エラー番号:{error.digest}</p>
      )}
    </PageContainer>
  );
}
