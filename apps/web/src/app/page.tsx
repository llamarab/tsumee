import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import PageContainer from "@/components/PageContainer";
import { Button } from "@/components/ui/button";
import {
  articleBodyText,
  articleField,
  articleTitleField,
  articleTitleText,
} from "@/lib/articleStyles";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";
import { cn } from "@/lib/utils";

// トップページ。ログインしていない人に見せる。
// ログインしたあとの /home(記事を書く画面)と同じ形にし、書く欄の代わりにサービスの説明を出す。
// (左のサイドバーも、ログインしていない人向けの形で出る。components/Sidebar.tsx)
// サーバーで HTML を作る(SSR)ので、検索エンジンも中身を読める。
// ログイン中の人は、いつもの /home へ移す
export const metadata: Metadata = {
  // layout の「〜 | サイト名」の形ではなく、サイト名だけにする
  title: { absolute: `${SITE_NAME} - 招待した人だけで読み書きするブログ` },
  description: SITE_DESCRIPTION,
};

export default async function TopPage() {
  const user = await getCurrentUser();
  if (user) {
    redirect("/home");
  }

  return (
    <PageContainer size="wide" className="flex-1">
      {/*
        /home のタイトルの欄・本文の欄・投稿ボタンと同じ位置と見た目にする(articleStyles)。
        タイトルの欄の位置にサイト名、本文の欄の位置に説明、投稿ボタンの位置にログインのボタン
      */}
      <div className="grid gap-4">
        <h1 className={cn(articleTitleField, articleTitleText)}>{SITE_NAME}</h1>
        <p className={cn(articleField, articleBodyText, "m-0 min-h-72 text-foreground/75")}>
          招待した人だけがグループに入れる、クローズドなブログです。
          {"\n"}
          記事ごとに公開するグループを選べ、自分だけの非公開の記事も書けます。
        </p>
        <Button asChild>
          <Link href="/login">ログインして、書きはじめる</Link>
        </Button>
      </div>
    </PageContainer>
  );
}
