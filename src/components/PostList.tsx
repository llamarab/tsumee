import type { ComponentProps } from "react";
import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { Calendar03Icon } from "@hugeicons/core-free-icons";
import PostListViewToggle from "@/components/PostListViewToggle";
import PostDayNav from "@/components/PostDayNav";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";

type View = "list" | "card";

type PostItem = {
  uuid: string;
  title: string;
  authorName: string;
  createdAt: Date;
};

function formatDate(date: Date): string {
  return date.toLocaleDateString("ja-JP", { timeZone: "Asia/Tokyo" });
}

// 1日ずつ表示するときは日付が全部同じなので、代わりに時刻を出す
function formatTime(date: Date): string {
  return date.toLocaleTimeString("ja-JP", {
    timeZone: "Asia/Tokyo",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// 投稿の一覧(グループページと、自分の投稿一覧ページで使う)。表示方法(リスト/カード)はユーザーごとの設定で切り替わる。
// day を渡すと、その日の投稿だけを出す「1日ずつ」の表示になり、上に日付の切り替えが付く
export default function PostList({
  posts,
  view,
  day,
  modeToggleHref,
}: {
  posts: PostItem[];
  view: View;
  /** 1日ずつ表示するときの、表示中の日と前後の日へのリンク */
  day?: ComponentProps<typeof PostDayNav>;
  /** 「1日ずつ」と「すべて」を切り替えるリンク */
  modeToggleHref: string;
}) {
  const isDayMode = day !== undefined;
  return (
    // 上のページ名・説明との間は広めに空ける
    <section className="mt-5">
      {/*
        「投稿一覧」の見出しは文字を減らすため画面には出さない(読み上げ用に残す)。
        表示方法の切り替えだけを右端に置き、投稿との間に少し隙間を空ける
      */}
      <h2 className="sr-only">投稿一覧</h2>
      {/*
        3列に分け、日付の切り替えを真ん中に置く(右のボタンの幅に引っぱられず、ちょうど中央に来るよう
        左右の列を同じ幅にしている)。すべてのときは真ん中を空けておく
      */}
      <div className="mb-3 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <div />
        <div>{day && <PostDayNav {...day} />}</div>
        <div className="flex justify-end gap-1">
          {/* 押すたびに「1日ずつ」と「すべて」が切り替わる。1日ずつのときは押された見た目にする */}
          <Button
            asChild
            size="icon-sm"
            variant={isDayMode ? "secondary" : "ghost"}
          >
            <Link
              href={modeToggleHref}
              aria-pressed={isDayMode}
              aria-label="日付ごとに表示"
              title={isDayMode ? "すべての投稿を表示" : "日付ごとに表示"}
            >
              <HugeiconsIcon icon={Calendar03Icon} />
            </Link>
          </Button>
          <PostListViewToggle view={view} />
        </div>
      </div>

      {posts.length === 0 ? (
        // 投稿が無いときの文言は、上の日付と同じく真ん中にそろえる
        <p className="py-8 text-center text-sm text-muted-foreground">
          {isDayMode ? "この日の投稿はありません" : "まだ投稿がありません"}
        </p>
      ) : view === "card" ? (
        <ul className="list-none p-0 m-0 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {posts.map((post) => (
            <li key={post.uuid}>
              <Link
                href={`/posts/${post.uuid}`}
                className="block h-full rounded-lg border border-border bg-card p-4 no-underline text-inherit hover:bg-accent"
              >
                {/*
                  カードの大きさをそろえるため、タイトルは2行まで(超えた分は「…」)にし、
                  1行のタイトルでも2行分の高さを取る。フォントは記事ページのタイトルと同じにする
                */}
                <p
                  className="m-0 h-[2lh] break-words line-clamp-2 font-article-title"
                  title={post.title}
                >
                  {post.title}
                </p>
                {/* 投稿者はアイコン+名前で、カードの右下に出す */}
                <div className="mt-3 flex items-center justify-end gap-2 text-sm text-muted-foreground">
                  <Avatar size="sm">
                    <AvatarFallback className="bg-avatar text-foreground">
                      {Array.from(post.authorName)[0]}
                    </AvatarFallback>
                  </Avatar>
                  <span className="min-w-0 truncate">{post.authorName}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="list-none p-0 m-0 border-t border-border">
          {posts.map((post) => (
            <li key={post.uuid} className="border-b border-border">
              <Link
                href={`/posts/${post.uuid}`}
                className="flex items-baseline gap-3 px-3 py-2 no-underline text-inherit hover:bg-accent"
              >
                {/* タイトルは記事ページと同じフォント(Zen Kaku Gothic New)にする */}
                <span className="flex-1 min-w-0 truncate font-article-title">{post.title}</span>
                <span className="shrink-0 text-sm text-muted-foreground">{post.authorName}</span>
                <span className="shrink-0 text-sm text-muted-foreground tabular-nums">
                  {isDayMode ? formatTime(post.createdAt) : formatDate(post.createdAt)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
