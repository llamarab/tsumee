import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { LockIcon, PencilEdit02Icon, UserGroupIcon } from "@hugeicons/core-free-icons";
import { getCurrentUser } from "@/lib/session";
import AppPreview from "@/components/landing/AppPreview";
import LegalLinks from "@/components/LegalLinks";
import { Button } from "@/components/ui/button";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";
import { emphasisText } from "@/lib/textStyles";
import { cn } from "@/lib/utils";

// トップページ(LP)。ログインしていない人に、どんなサイトかを伝えて、ログインへ案内する
// (このサイトは、ログインしないと使えない。サイドバーも出さない)。
// 上から「最初の画面 → できること → 使い方 → もう一度ボタン」の順に、縦にスクロールして読む。
// サーバーで HTML を作る(SSR)ので、検索エンジンも中身を読める。
// ログイン中の人は、いつもの /home へ移す
export const metadata: Metadata = {
  // layout の「〜 | サイト名」の形ではなく、サイト名だけにする
  title: { absolute: `${SITE_NAME} - 日常を気軽に記録するブログ` },
  description: SITE_DESCRIPTION,
};

/** できること(3つ) */
const FEATURES: { icon: IconSvgElement; title: string; body: string }[] = [
  {
    icon: PencilEdit02Icon,
    title: "気軽に書ける",
    body: "開いたらすぐ書ける画面。書きかけの内容は自動で残るので、途中で閉じても大丈夫です。",
  },
  {
    icon: UserGroupIcon,
    title: "招待した人とだけ共有",
    body: "家族や友だちとグループを作って、招待した人だけが読める場所で共有できます。",
  },
  {
    icon: LockIcon,
    title: "自分だけの記事も",
    body: "公開先を選ばなければ、自分だけが読める記事に。日記やメモにも使えます。",
  },
];

/** 使い方(3ステップ) */
const STEPS: { title: string; body: string }[] = [
  { title: "書く", body: "その日のできごとや、思ったことを書きます。" },
  { title: "グループに招待する", body: "グループを作り、招待リンクを共有したい人に送ります。" },
  { title: "公開先を選ぶ", body: "記事ごとに、どのグループに見せるかを選べます。" },
];

// スクロールして見えてきたときに、下からふわっと出す(globals.css の lp-reveal。対応していないブラウザでは最初から見える)
const reveal = "lp-reveal";

export default async function TopPage() {
  const user = await getCurrentUser();
  if (user) {
    redirect("/home");
  }

  return (
    <div className="flex flex-1 flex-col">
      {/* 上のバー: 左にロゴ、右にログイン */}
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-5">
        <span className="font-logo text-2xl text-primary" aria-hidden="true">
          {SITE_NAME}
        </span>
        <Button asChild variant="ghost" size="sm">
          <Link href="/login">ログイン</Link>
        </Button>
      </header>

      <main className="flex-1">
        {/* 最初の画面: 左に説明とボタン、右に書く画面の見本(スマホでは縦に並べる) */}
        <section className="mx-auto grid w-full max-w-5xl items-center gap-12 px-6 pt-10 pb-20 md:grid-cols-2 md:pt-16 md:pb-28">
          <div className="animate-rise-in text-center md:text-left">
            {/* ロゴは丸文字の太字・橙(サイドバーと同じ) */}
            <h1 className="font-logo text-5xl/tight text-primary md:text-6xl/tight">{SITE_NAME}</h1>
            {/* 言葉のまとまり(inline-block)ごとに折り返し、狭い画面でも変なところで改行しないようにする */}
            <p className="mt-6 text-xl/relaxed font-bold tracking-wider text-foreground/80 sm:text-2xl/relaxed">
              <span className="inline-block">日常で起きたこと、</span>
              <span className="inline-block">思ったことを</span>
              <br />
              <span className="inline-block">気軽に記録しよう。</span>
            </p>
            <p className="mt-4 text-sm/relaxed text-muted-foreground">
              <span className="inline-block">グループを作って</span>
              <span className="inline-block">招待した人とだけ共有したり、</span>
              <br />
              <span className="inline-block">自分だけの非公開の記事を</span>
              <span className="inline-block">書いたりできます。</span>
            </p>
            <Button asChild size="lg" className="mt-8 w-full max-w-xs text-base">
              <Link href="/login">利用する</Link>
            </Button>
          </div>
          <div className="flex animate-rise-in justify-center [animation-delay:150ms]">
            <AppPreview />
          </div>
        </section>

        {/* できること */}
        <Section title="できること" className="bg-card">
          <ul className="m-0 grid list-none gap-5 p-0 md:grid-cols-3">
            {FEATURES.map((f) => (
              <li
                key={f.title}
                className={cn(reveal, "rounded-2xl border border-border bg-background p-6")}
              >
                <span className="flex size-11 items-center justify-center rounded-full bg-accent text-primary">
                  <HugeiconsIcon icon={f.icon} strokeWidth={2} className="size-5.5" />
                </span>
                <h3 className={cn("mt-4 text-base", emphasisText)}>{f.title}</h3>
                <p className="mt-2 text-sm/relaxed text-muted-foreground">{f.body}</p>
              </li>
            ))}
          </ul>
        </Section>

        {/* 使い方 */}
        <Section title="使い方">
          <ol className="m-0 grid list-none gap-8 p-0 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className={cn(reveal, "text-center")}>
                <span className="mx-auto flex size-10 items-center justify-center rounded-full bg-primary font-bold text-primary-foreground">
                  {i + 1}
                </span>
                <h3 className={cn("mt-4 text-base", emphasisText)}>{s.title}</h3>
                <p className="mt-2 text-sm/relaxed text-muted-foreground">{s.body}</p>
              </li>
            ))}
          </ol>
        </Section>

        {/* 最後にもう一度ボタン */}
        <section className="px-6 pb-24">
          <div
            className={cn(
              reveal,
              "mx-auto max-w-3xl rounded-3xl bg-primary px-6 py-14 text-center text-primary-foreground",
            )}
          >
            <p className="text-xl/relaxed font-bold tracking-wider">
              <span className="inline-block">今日のできごとを、</span>
              <span className="inline-block">書いてみよう。</span>
            </p>
            <Button
              asChild
              size="lg"
              variant="secondary"
              className="mt-6 w-full max-w-xs text-base text-primary"
            >
              <Link href="/login">{SITE_NAME} をはじめる</Link>
            </Button>
          </div>
        </section>
      </main>

      {/* 画面のいちばん下に、利用規約とプライバシーポリシー */}
      <LegalLinks />
    </div>
  );
}

/** 見出し付きの区切り(できること・使い方) */
function Section({
  title,
  className,
  children,
}: {
  title: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cn("px-6 py-20", className)}>
      <div className="mx-auto max-w-5xl">
        <h2 className={cn(reveal, "mb-10 text-center text-xl", emphasisText)}>{title}</h2>
        {children}
      </div>
    </section>
  );
}
