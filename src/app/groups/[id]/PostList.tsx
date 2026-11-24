import Link from "next/link";
import { Button } from "@/components/ui/button";
import { setPostListView } from "@/lib/userSettingsActions";

type View = "list" | "card";

type PostItem = {
  uuid: string;
  title: string;
  authorName: string;
  createdAt: Date;
};

const VIEW_LABELS: Record<View, string> = {
  list: "リスト",
  card: "カード",
};

function formatDate(date: Date): string {
  return date.toLocaleDateString("ja-JP", { timeZone: "Asia/Tokyo" });
}

// グループページの投稿一覧。表示方法(リスト/カード)はユーザーごとの設定で切り替わる
export default function PostList({
  posts,
  view,
}: {
  posts: PostItem[];
  view: View;
}) {
  return (
    <section>
      <div className="flex items-center justify-between gap-2">
        <h2>投稿一覧</h2>
        {/* 押したボタンの value がサーバーに送られ、設定として保存される */}
        <form action={setPostListView} className="flex gap-1" aria-label="表示方法">
          {(Object.keys(VIEW_LABELS) as View[]).map((v) => (
            <Button
              key={v}
              type="submit"
              name="view"
              value={v}
              size="sm"
              variant={v === view ? "secondary" : "ghost"}
              aria-pressed={v === view}
            >
              {VIEW_LABELS[v]}
            </Button>
          ))}
        </form>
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
                  className="m-0 h-[2lh] font-bold break-words line-clamp-2"
                  title={post.title}
                >
                  {post.title}
                </p>
                <p className="m-0 mt-2 truncate text-sm text-muted-foreground">
                  {post.authorName}
                </p>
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
                className="flex items-baseline gap-3 py-2 no-underline text-inherit hover:bg-accent"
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
