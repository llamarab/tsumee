import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import PostList from "@/components/PostList";
import PageContainer from "@/components/PageContainer";

// 自分が書いた記事の一覧(サイドバーの「投稿一覧」から開く)。
// 見た目はグループページの投稿一覧とそろえている
export default async function MyPostsPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const posts = await prisma.post.findMany({
    where: { authorId: user.id },
    orderBy: { createdAt: "desc" },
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
