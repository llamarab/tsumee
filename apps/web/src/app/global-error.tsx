"use client"; // エラー画面(エラーバウンダリ)はクライアントコンポーネントにする決まり

import { pageTitleText } from "@/lib/textStyles";
import { useEffect } from "react";
import Link from "next/link";
import "./globals.css";
import { Button } from "@/components/ui/button";
import { SITE_NAME } from "@/lib/site";

// レイアウト(サイドバーなど)で予想していないエラーが起きたときの画面。
// 例: API が止まっていて、サイドバーがログイン中のユーザーを取得できないとき。
// レイアウトの代わりに出るので、<html> と <body> を自分で書き、CSS も読み込み直す。
// (フォントはレイアウトで読み込んでいるので使えない。端末に入っているゴシック体になる)
export default function GlobalError({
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
    <html lang="ja" className="h-full antialiased">
      <body className="flex min-h-full flex-col font-sans">
        {/* クライアントコンポーネントでは metadata を使えないので、<title> で付ける */}
        <title>{`エラー | ${SITE_NAME}`}</title>
        <main className="mx-auto my-10 w-full max-w-100 px-4 text-center">
          <h1 className={pageTitleText}>問題が発生しました</h1>
          <p className="mt-3 text-sm text-muted-foreground">
            時間をおいて、もう一度お試しください。
          </p>
          <div className="mt-6 flex justify-center gap-3">
            {/* データを取り直してから、表示し直す */}
            <Button onClick={() => retry()}>もう一度試す</Button>
            <Button asChild variant="outline">
              <Link href="/">トップへ戻る</Link>
            </Button>
          </div>
          {error.digest && (
            <p className="mt-6 text-xs text-muted-foreground">エラー番号:{error.digest}</p>
          )}
        </main>
      </body>
    </html>
  );
}
