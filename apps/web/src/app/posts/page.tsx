import { getCurrentUser } from "@/lib/session";
import { notFound, redirect } from "next/navigation";
import PostList from "@/components/PostList";
import PageContainer from "@/components/PageContainer";
import PostSearchBox from "@/components/PostSearchBox";
import { loadPostPeriod } from "@/lib/postDates";
import { LIMITS } from "@noname/shared/limits";
import { emphasisText } from "@/lib/textStyles";
import { cn } from "@/lib/utils";

// 自分が書いた記事の一覧(サイドバーの「投稿一覧」から開く)。
// 見た目はグループページの投稿一覧とそろえている
export default async function MyPostsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const params = await searchParams;
  // ?q= があれば、タイトルか本文にその言葉が含まれる投稿だけを、日付に関係なくすべての中から探す
  const query = typeof params.q === "string" ? params.q.trim().slice(0, LIMITS.searchQuery) : "";

  // 最初はすべての投稿を並べる(グループページとは逆)。?date= で日付ごと、?month= で月ごとになる
  const result = await loadPostPeriod({
    apiPath: query ? `/posts?author=me&q=${encodeURIComponent(query)}` : "/posts?author=me",
    basePath: "/posts",
    searchParams: query ? {} : params,
    defaultMode: "all",
  });
  if (!result) {
    notFound();
  }

  return (
    // グループページと同じく、上の余白を広めにとって全体を少し下げている
    <PageContainer size="list" className="mt-20" hoverFrames>
      {/* 見出しと説明は、グループページと同じく中央にそろえる */}
      <h1 className={cn("text-center text-lg/snug", emphasisText)}>投稿一覧</h1>
      {/* グループページの説明の行と高さをそろえ、下の一覧の位置を合わせる */}
      <p className="h-[1lh] truncate text-center text-xs text-muted-foreground">自分が書いた記事</p>

      <PostList
        view={user.postListView}
        period={result.period}
        posts={result.posts}
        more={result.more}
        search={{ box: <PostSearchBox basePath="/posts" query={query} />, query }}
        // 自分の記事しか出ないので、投稿者(アイコン+名前)は出さない
        showAuthor={false}
      />
    </PageContainer>
  );
}
