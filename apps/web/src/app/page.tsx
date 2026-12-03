import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import PageContainer from "@/components/PageContainer";
import { Button } from "@/components/ui/button";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";

// トップページ(LP)。ログインしていない人に、どんなサービスかを伝えて、登録・ログインへ案内する。
// サーバーで HTML を作る(SSR)ので、検索エンジンも中身を読める。
// ログイン中の人は、いつもの /home へ移す
export const metadata: Metadata = {
  // layout の「〜 | サイト名」の形ではなく、サイト名だけにする
  title: { absolute: `${SITE_NAME} - 招待した人だけで読み書きするブログ` },
  description: SITE_DESCRIPTION,
};

const FEATURES = [
  {
    title: "招待した人だけのグループ",
    body: "グループに入れるのは、招待リンクを受け取った人だけ。家族や友だち、サークルの仲間など、知っている人とだけ共有できます。",
  },
  {
    title: "1つの記事を、いくつものグループに",
    body: "同じ記事を、家族のグループにも友だちのグループにも。公開するグループは、あとからいつでも変えられます。",
  },
  {
    title: "自分だけの非公開の記事も",
    body: "投稿先を選ばなければ、あなたにしか見えない記事になります。日記やメモとしても使えます。",
  },
];

const STEPS = [
  { title: "登録する", body: "ユーザー名・メールアドレス・パスワードだけで始められます。" },
  {
    title: "グループに入る",
    body: "グループを作って招待リンクを送るか、招待リンクから参加します。",
  },
  { title: "書く", body: "記事を書いて、読んでほしいグループを選んで投稿します。" },
];

export default async function LandingPage() {
  const user = await getCurrentUser();
  if (user) {
    redirect("/home");
  }

  return (
    <PageContainer size="list" className="my-16">
      {/* 一番上: ひとことの説明と、登録・ログインのボタン */}
      <section className="text-center">
        <p className="text-sm text-muted-foreground">{SITE_NAME}</p>
        <h1 className="mt-2 text-2xl/snug font-bold sm:text-3xl/snug">
          知っている人とだけ、
          <br />
          記事を読み書きする場所
        </h1>
        <p className="mx-auto mt-4 max-w-120 text-muted-foreground">{SITE_DESCRIPTION}</p>
        <div className="mt-8 flex justify-center gap-3">
          <Button asChild size="lg">
            <Link href="/signup">新規登録</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/login">ログイン</Link>
          </Button>
        </div>
      </section>

      <section className="mt-20">
        <h2 className="text-center text-xl/snug">できること</h2>
        <ul className="m-0 mt-6 grid list-none gap-4 p-0 sm:grid-cols-3">
          {FEATURES.map((feature) => (
            <li key={feature.title} className="rounded-lg border border-border bg-card p-5">
              <h3 className="text-base/snug font-bold">{feature.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{feature.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-20">
        <h2 className="text-center text-xl/snug">はじめかた</h2>
        <ol className="m-0 mt-6 grid list-none gap-4 p-0 sm:grid-cols-3">
          {STEPS.map((step, i) => (
            <li key={step.title} className="p-2 text-center">
              <span className="mx-auto flex size-8 items-center justify-center rounded-full bg-primary text-sm text-primary-foreground">
                {i + 1}
              </span>
              <h3 className="mt-3 text-base/snug font-bold">{step.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-20 text-center">
        <Button asChild size="lg">
          <Link href="/signup">はじめる</Link>
        </Button>
        <p className="mt-3 text-sm text-muted-foreground">
          アカウントをお持ちの方は <Link href="/login">ログイン</Link>
        </p>
      </section>
    </PageContainer>
  );
}
