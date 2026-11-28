import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import PostList from "@/components/PostList";
import PageContainer from "@/components/PageContainer";
import { findPostsOfDay, formatDateLabel, parseDateKey, toDateKey } from "@/lib/postDates";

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

  // 最初はすべての投稿を並べる(グループページとは逆)。?date= を付けると、その日の投稿だけを出す
  const basePath = "/posts";
  const dateKey = parseDateKey((await searchParams).date);
  const postWhere = { authorId: user.id };

  const day = dateKey ? await findPostsOfDay(postWhere, dateKey) : null;
  const posts =
    day?.posts ??
    (await prisma.post.findMany({
      where: postWhere,
      orderBy: { createdAt: "desc" },
    }));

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
        // 1日ずつに切り替えるときは今日から始める
        modeToggleHref={dateKey ? basePath : `${basePath}?date=${toDateKey(new Date())}`}
        day={
          day && dateKey
            ? {
                dateKey,
                label: formatDateLabel(dateKey),
                prevHref: day.prevDate && `${basePath}?date=${day.prevDate}`,
                nextHref: day.nextDate && `${basePath}?date=${day.nextDate}`,
                basePath,
              }
            : undefined
        }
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
