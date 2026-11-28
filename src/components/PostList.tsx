import Link from "next/link";
import PostListViewToggle from "@/components/PostListViewToggle";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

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

// 投稿の一覧(グループページと、自分の投稿一覧ページで使う)。表示方法(リスト/カード)はユーザーごとの設定で切り替わる
export default function PostList({
  posts,
  view,
}: {
  posts: PostItem[];
  view: View;
}) {
  return (
    // 上のページ名・説明との間は広めに空ける
    <section className="mt-5">
      {/*
        「投稿一覧」の見出しは文字を減らすため画面には出さない(読み上げ用に残す)。
        表示方法の切り替えだけを右端に置き、投稿との間に少し隙間を空ける
      */}
      <h2 className="sr-only">投稿一覧</h2>
      <div className="mb-3 flex justify-end">
        <PostListViewToggle view={view} />
      </div>

      {posts.length === 0 ? (
        <p className="text-sm text-muted-foreground">まだ投稿がありません</p>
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
                  1行のタイトルでも2行分の高さを取る
                */}
                <p
                  className="m-0 h-[2lh] break-words line-clamp-2"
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
                <span className="flex-1 min-w-0 truncate">{post.title}</span>
                <span className="shrink-0 text-sm text-muted-foreground">{post.authorName}</span>
                <span className="shrink-0 text-sm text-muted-foreground tabular-nums">
                  {formatDate(post.createdAt)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
