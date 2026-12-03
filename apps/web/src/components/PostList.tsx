import { periodHref, type PostPeriod } from "@/lib/postDates";
import type { ReactNode } from "react";
import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { Calendar03Icon } from "@hugeicons/core-free-icons";
import PostListViewToggle from "@/components/PostListViewToggle";
import PostPeriodNav from "@/components/PostPeriodNav";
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
// period で「すべて」「日付ごと」「月ごと」の表示が決まる。日付ごと・月ごとのときは、上に日付(月)の切り替えが付く
export default function PostList({
  posts,
  view,
  period,
  search,
}: {
  posts: PostItem[];
  view: View;
  /** 表示のしかたと、切り替えのリンク(loadPostPeriod で作る) */
  period: PostPeriod;
  /** 検索欄と、検索中のキーワード(投稿一覧ページだけ。左端に検索欄を置く) */
  search?: { box: ReactNode; query: string };
}) {
  const { mode, nav, hrefs } = period;
  // 記事へのリンクに今の一覧の URL を付けておき、記事を削除したらここへ戻す
  const postHref = (uuid: string) =>
    `/posts/${uuid}?from=${encodeURIComponent(periodHref(period))}`;
  const isDayMode = mode === "day";
  const isPeriodMode = mode !== "all";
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
        <div>{search?.box}</div>
        <div>{nav && <PostPeriodNav {...nav} />}</div>
        <div className="flex justify-end gap-1">
          {/*
            📅を押すたびに「すべて」と「日付ごと(月ごと)」が切り替わる。日付ごと・月ごとのときは押された見た目にする。
            日付ごとか月ごとかは、真ん中の日付を押して開くカレンダーの「月｜日」で選ぶ
          */}
          <Button asChild size="icon-sm" variant={isPeriodMode ? "secondary" : "ghost"}>
            <Link
              href={isPeriodMode ? hrefs.all : hrefs.day}
              aria-pressed={isPeriodMode}
              aria-label="日付ごとに表示"
              title={isPeriodMode ? "すべての投稿を表示" : "日付ごとに表示"}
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
          {search?.query
            ? `「${search.query}」に一致する投稿はありません`
            : mode === "day"
              ? "この日の投稿はありません"
              : mode === "month"
                ? "この月の投稿はありません"
                : "まだ投稿がありません"}
        </p>
      ) : view === "card" ? (
        <ul className="m-0 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2">
          {posts.map((post) => (
            <li key={post.uuid}>
              <Link
                href={postHref(post.uuid)}
                className="block h-full rounded-lg border border-border bg-card p-4 text-inherit no-underline hover:bg-accent"
              >
                {/*
                  カードの大きさをそろえるため、タイトルは2行まで(超えた分は「…」)にし、
                  1行のタイトルでも2行分の高さを取る。フォントは記事ページのタイトルと同じにする
                */}
                <p
                  className="m-0 line-clamp-2 h-[2lh] font-article-title break-words"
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
        <ul className="m-0 list-none border-t border-border p-0">
          {posts.map((post) => (
            <li key={post.uuid} className="border-b border-border">
              <Link
                href={postHref(post.uuid)}
                className="flex items-baseline gap-3 px-3 py-2 text-inherit no-underline hover:bg-accent"
              >
                {/* タイトルは記事ページと同じフォント(Zen Kaku Gothic New)にする */}
                <span className="min-w-0 flex-1 truncate font-article-title">{post.title}</span>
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
