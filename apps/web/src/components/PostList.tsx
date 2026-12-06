import { periodHref, type PostListItem, type PostListMore, type PostPeriod } from "@/lib/postDates";
import type { ReactNode } from "react";
import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { Calendar03Icon } from "@hugeicons/core-free-icons";
import PostListViewToggle from "@/components/PostListViewToggle";
import PostPeriodNav from "@/components/PostPeriodNav";
import PostItems from "@/components/PostItems";
import { PostListViewProvider } from "@/components/PostListView";
import { Button } from "@/components/ui/button";
import { toolbarButtonClass } from "@/components/toolbarButton";

type View = "list" | "card";

// 投稿の一覧(グループページと、自分の投稿一覧ページで使う)。表示方法(リスト/カード)はユーザーごとの設定で切り替わる。
// period で「すべて」「日付ごと」「月ごと」の表示が決まる。日付ごと・月ごとのときは、上に日付(月)の切り替えが付く
export default function PostList({
  posts,
  more,
  view,
  period,
  search,
  showAuthor = true,
}: {
  /** 最初の20件 */
  posts: PostListItem[];
  /** 「もっと見る」で続きを読むための情報(loadPostPeriod で作る) */
  more: PostListMore;
  view: View;
  /** 表示のしかたと、切り替えのリンク(loadPostPeriod で作る) */
  period: PostPeriod;
  /** 検索(虫眼鏡のボタンと検索欄)と、検索中のキーワード(左端に置く) */
  search?: { box: ReactNode; query: string };
  /** 投稿者(アイコン+名前)を出すか。自分の記事しか出ない投稿一覧ページでは出さない */
  showAuthor?: boolean;
}) {
  const { mode, nav, hrefs } = period;
  const isDayMode = mode === "day";
  const isPeriodMode = mode !== "all";
  return (
    // 上のページ名・説明との間は広めに空ける
    // 表示方法(リスト/カード)は、切り替えボタンと中身で共有する(押したらすぐ切り替わる)
    <PostListViewProvider view={view}>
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
          {/* 左端は検索(虫眼鏡を押すと、右へ検索欄が出る) */}
          <div className="flex items-center">{search?.box}</div>
          <div>{nav && <PostPeriodNav {...nav} />}</div>
          <div className="flex items-center justify-end gap-1">
            {/*
            📅を押すたびに「すべて」と「日付ごと(月ごと)」が切り替わる。日付ごと・月ごとのときは押された見た目にする。
            日付ごとか月ごとかは、真ん中の日付を押して開くカレンダーの「月｜日」で選ぶ
          */}
            <Button
              asChild
              size="icon"
              variant="ghost"
              className={toolbarButtonClass(isPeriodMode)}
            >
              <Link
                href={isPeriodMode ? hrefs.all : hrefs.day}
                aria-pressed={isPeriodMode}
                aria-label="日付ごとに表示"
                title={isPeriodMode ? "すべての投稿を表示" : "日付ごとに表示"}
              >
                <HugeiconsIcon icon={Calendar03Icon} />
              </Link>
            </Button>
            <PostListViewToggle />
          </div>
        </div>

        {posts.length === 0 ? (
          // 投稿が無いときの文言は、上の日付と同じく真ん中にそろえる
          <p className="py-8 text-center text-xs text-muted-foreground">
            {search?.query
              ? `「${search.query}」に一致する投稿はありません`
              : mode === "day"
                ? "この日の投稿はありません"
                : mode === "month"
                  ? "この月の投稿はありません"
                  : "まだ投稿がありません"}
          </p>
        ) : (
          // 中身(リスト/カード)と「もっと見る」は、ブラウザで続きを読むのでクライアントコンポーネントにしている。
          // 期間や検索が変わったら(key が変わったら)、読んだ続きを捨てて作り直す
          <PostItems
            key={`${more.apiPath}|${more.nextCursor}`}
            posts={posts}
            more={more}
            isDayMode={isDayMode}
            from={periodHref(period)}
            showAuthor={showAuthor}
          />
        )}
      </section>
    </PostListViewProvider>
  );
}
