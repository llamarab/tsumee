import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";

export default async function HomePage() {
  const user = await getCurrentUser();

  
  if (!user) {
    return (
      <main style={{ maxWidth: 400, margin: "40px auto" }}>
        <h1>招待制グループブログへようこそ</h1>
        <p>グループ内だけで共有できる、招待制のブログです。</p>
        <p>
          <Link href="/login">ログイン</Link> / <Link href="/signup">新規登録</Link>
        </p>
      </main>
    );
  }

  const memberships = await prisma.groupMembership.findMany({
    where: { userId: user.id },
    select: { groupId: true },
  });

  const groupIds = memberships.map((m) => m.groupId);

  const posts = await prisma.post.findMany({
    where: { groupId: { in: groupIds } },
    include: { author: true, group: true },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  return (
    <main style={{ maxWidth: 600, margin: "40px auto" }}>
      <h1>ホーム</h1>
      <nav>
        <Link href="/groups">グループ一覧</Link> | <Link href="/mypage">マイページ</Link>
      </nav>

      <ul>
        {posts.map((post) => (
          <li key={post.id}>
            <Link href={`/posts/${post.uuid}`}>{post.title}</Link>
            <p>{post.group.name} - {post.author.username}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}