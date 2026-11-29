import { getCurrentUser } from "@/lib/session";
import { redirect } from "next/navigation";
import PostList from "@/components/PostList";
import PageContainer from "@/components/PageContainer";
import { loadPostPeriod } from "@/lib/postDates";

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

  // 最初はすべての投稿を並べる(グループページとは逆)。?date= で日付ごと、?month= で月ごとになる
  const { posts, period } = await loadPostPeriod({
    where: { authorId: user.id },
    basePath: "/posts",
    searchParams: await searchParams,
    defaultMode: "all",
  });

  return (
    // グループページと同じく、上の余白を広めにとって全体を少し下げている
    <PageContainer size="list" className="mt-20">
      <h1 className="text-xl/snug">投稿一覧</h1>
      {/* グループページの説明の行と高さをそろえ、下の一覧の位置を合わせる */}
      <p className="h-[1lh] truncate text-sm text-muted-foreground">
        自分が書いた記事
      </p>

      <PostList
        view={user.postListView}
        period={period}
        posts={posts.map((post) => ({
          uuid: post.uuid,
          title: post.title,
          authorName: user.username,
          createdAt: post.createdAt,
        }))}
      />
    </PageContainer>
  );
}
