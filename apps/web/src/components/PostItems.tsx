"use client";

import { useState } from "react";
import Link from "next/link";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { usePostListView } from "@/components/PostListView";
import { apiGet } from "@/lib/apiClient";
import type { ApiPostList, PostListItem, PostListMore } from "@/lib/postDates";
import { emphasisText } from "@/lib/textStyles";
import { cn } from "@/lib/utils";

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

/** API のパスに ?cursor= を足す(すでに ? があれば & でつなぐ) */
function withCursor(apiPath: string, cursor: string): string {
  const separator = apiPath.includes("?") ? "&" : "?";
  return `${apiPath}${separator}cursor=${encodeURIComponent(cursor)}`;
}

// 記事の行・カードが出てくるときの動き(globals.css の rise-in)
const riseIn = "animate-rise-in motion-reduce:animate-none";

/**
 * 投稿一覧の中身(リスト/カード)と「もっと見る」ボタン。
 *
 * 最初の20件(posts)はサーバーで作った HTML のまま出す(SSR)。
 * 「もっと見る」を押すと、続きをブラウザから web の中継口(/api/...)経由で取りに行き(CSR)、下に足す。
 * 続きの取り出しは React Query の useInfiniteQuery に任せる(何ページ目まで読んだか・読み込み中・エラーを持ってくれる)
 */
export default function PostItems({
  posts,
  more,
  isDayMode,
  from,
  showAuthor,
}: {
  /** 最初の20件(サーバーで取ったもの) */
  posts: PostListItem[];
  more: PostListMore;
  /** 日付ごとの表示なら、日付の代わりに時刻を出す */
  isDayMode: boolean;
  /** 今の一覧の URL。記事へのリンクに ?from= で付け、記事を削除したらここへ戻す */
  from: string;
  /** 投稿者(アイコン+名前)を出すか */
  showAuthor: boolean;
}) {
  // 表示方法(リスト/カード)は、切り替えボタンと共有している(押したらすぐ切り替わる)
  const { view } = usePostListView();
  const postHref = (uuid: string) => `/posts/${uuid}?from=${encodeURIComponent(from)}`;

  // 「もっと見る」を一度押すまでは、続きを取りに行かない
  const [started, setStarted] = useState(false);

  const query = useInfiniteQuery({
    // 期間や検索の条件(apiPath)と、続きの始まり(nextCursor)ごとに別のデータとして扱う
    queryKey: ["posts", more.apiPath, more.nextCursor],
    queryFn: ({ pageParam }) => apiGet<ApiPostList>(withCursor(more.apiPath, pageParam)),
    // 1回目は、サーバーから受け取った続きの目印から読む
    initialPageParam: more.nextCursor ?? "",
    // 読んだページに続きの目印があれば、それが次のページ。null なら続きは無い
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled: started && more.nextCursor !== null,
    // 一度読んだ続きは、ページを開き直すまで読み直さない。一覧から離れたら捨てる
    staleTime: Infinity,
    gcTime: 0,
  });

  // 最初の20件 + 「もっと見る」で読んだ分
  const loaded = (query.data?.pages ?? []).flatMap((page) =>
    page.posts.map((post) => ({ ...post, createdAt: new Date(post.createdAt) })),
  );
  const allPosts = [...posts, ...loaded];
  // 続きを1回も読んでいない間は、サーバーから受け取った目印で決める
  const hasMore = query.data ? query.hasNextPage : more.nextCursor !== null;
  const isLoading = query.isFetching;

  function loadMore() {
    if (!started) {
      setStarted(true);
    } else if (!query.data) {
      // 1回目の読み込みに失敗したとき
      void query.refetch();
    } else {
      void query.fetchNextPage();
    }
  }

  return (
    <>
      {view === "card" ? (
        <ul className="m-0 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2">
          {allPosts.map((post) => (
            // 出てくるときは、下から少し浮き上がる(「もっと見る」で増えた分も)
            <li key={post.uuid} className={riseIn}>
              {/*
                マウスを乗せると、枠の色はそのままで少し浮く(上に動いて影が付く)。
                押した瞬間は、すっと沈む(元の高さに戻り、影も小さくなる)
              */}
              <Link
                href={postHref(post.uuid)}
                className="block h-full rounded-lg border border-border bg-card p-4 text-inherit no-underline transition-[translate,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 active:shadow-sm motion-reduce:transition-none motion-reduce:hover:translate-y-0"
              >
                {/*
                  カードの大きさをそろえるため、タイトルは2行まで(超えた分は「…」)にし、
                  1行のタイトルでも2行分の高さを取る。フォントは記事ページのタイトルと同じにする
                */}
                <p
                  className={cn(
                    "m-0 line-clamp-2 h-[2lh] font-article-title text-sm break-words",
                    emphasisText,
                  )}
                  title={post.title}
                >
                  {post.title}
                </p>
                {/*
                  カードの右下には、投稿者(アイコン+名前)を出す。
                  投稿者を出さないとき(自分の記事だけの投稿一覧ページ)は、代わりに作成日を出す
                  (日付ごとの表示なら、日付は上に出ているので時刻にする。リスト表示と同じ)
                */}
                <div className="mt-3 flex items-center justify-end gap-2 text-xs text-muted-foreground">
                  {showAuthor ? (
                    <>
                      <Avatar size="sm">
                        <AvatarFallback className="bg-avatar text-foreground">
                          {Array.from(post.authorName)[0]}
                        </AvatarFallback>
                      </Avatar>
                      <span className="min-w-0 truncate">{post.authorName}</span>
                    </>
                  ) : (
                    <span className="tabular-nums">
                      {isDayMode ? formatTime(post.createdAt) : formatDate(post.createdAt)}
                    </span>
                  )}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="m-0 list-none border-t border-border p-0">
          {allPosts.map((post) => (
            <li key={post.uuid} className={cn("border-b border-border", riseIn)}>
              <Link
                href={postHref(post.uuid)}
                className="group/row flex items-center gap-3 px-3 py-2 text-inherit no-underline"
              >
                {/* タイトルは記事ページと同じフォント(Zen Kaku Gothic New)にする */}
                <span
                  className={cn(
                    "min-w-0 flex-1 truncate font-article-title text-sm",
                    emphasisText,
                    // マウスを乗せると、タイトルが少しだけ右へずれて濃くなる(どの記事を指しているか分かるように)
                    "transition-[translate,color] duration-200 ease-out group-hover/row:translate-x-1 group-hover/row:text-foreground motion-reduce:transition-none motion-reduce:group-hover/row:translate-x-0",
                  )}
                >
                  {post.title}
                </span>
                {/* 投稿者は、カード表示と同じくアイコン+名前で出す */}
                {showAuthor && (
                  <span className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
                    <Avatar size="sm">
                      <AvatarFallback className="bg-avatar text-foreground">
                        {Array.from(post.authorName)[0]}
                      </AvatarFallback>
                    </Avatar>
                    {post.authorName}
                  </span>
                )}
                <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                  {isDayMode ? formatTime(post.createdAt) : formatDate(post.createdAt)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {query.isError && (
        <p className="mt-4 text-center text-sm text-destructive" role="alert">
          {query.error.message}
        </p>
      )}
      {(hasMore || query.isError) && (
        <div className="mt-4 flex justify-center">
          <Button variant="outline" onClick={loadMore} disabled={isLoading}>
            {isLoading ? "読み込み中..." : query.isError ? "もう一度読み込む" : "もっと見る"}
          </Button>
        </div>
      )}
    </>
  );
}
