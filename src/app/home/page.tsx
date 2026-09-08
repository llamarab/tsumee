import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { truncate } from "@/lib/text";
import { goToInviteCode } from "./actions";
import Link from "next/link";

const NEW_POST_WINDOW_HOURS = 24;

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

  const since = new Date(Date.now() - NEW_POST_WINDOW_HOURS * 60 * 60 * 1000);

  const memberships = await prisma.groupMembership.findMany({
    where: { userId: user.id },
    include: {
      group: {
        include: {
          posts: {
            where: { createdAt: { gte: since } },
            include: { author: true },
            orderBy: { createdAt: "desc" },
          },
        },
      },
    },
  });

  return (
    <main style={{ maxWidth: 600, margin: "40px auto" }}>
      <nav>
        <Link href="/groups">グループ一覧</Link> | <Link href="/mypage">マイページ</Link>
      </nav>

      <form action={goToInviteCode} style={{ margin: "16px 0" }}>
        <label htmlFor="code">招待コードをお持ちの方</label>
        <input type="text" id="code" name="code" placeholder="招待コードを入力" />
        <button type="submit">参加する</button>
      </form>

      {memberships.length === 0 ? (
        <div
          style={{
            border: "1px dashed #ccc",
            borderRadius: 8,
            padding: 24,
            textAlign: "center",
            marginTop: 16,
          }}
        >
          <p>まだ参加しているグループがありません。</p>
          <p style={{ color: "#666", fontSize: 14 }}>
            新しくグループを作るか、招待コードをお持ちなら上のフォームから参加できます。
          </p>
          <Link
            href="/groups/new"
            style={{
              display: "inline-block",
              marginTop: 8,
              padding: "8px 16px",
              background: "#333",
              color: "#fff",
              borderRadius: 6,
              textDecoration: "none",
            }}
          >
            グループを作成する
          </Link>
        </div>
      ) : (
        <>
          <h2>参加中のグループ</h2>
          {memberships.map((m) => (
            <section key={String(m.groupId)} style={{ marginBottom: 24 }}>
              <h3>{m.group.name}</h3>
              {m.group.posts.length === 0 ? (
                <p style={{ color: "#666" }}>新着記事はありません</p>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {m.group.posts.map((post) => (
                    <Link
                      key={post.id}
                      href={`/posts/${post.uuid}`}
                      style={{
                        display: "block",
                        border: "1px solid #ccc",
                        borderRadius: 8,
                        padding: 12,
                        textDecoration: "none",
                        color: "inherit",
                      }}
                    >
                      <h4 style={{ margin: 0 }}>{post.title}</h4>
                      <p style={{ margin: "4px 0", fontSize: 14, color: "#666" }}>
                        {post.author.username}
                      </p>
                      <p style={{ margin: 0 }}>{truncate(post.body, 100)}</p>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          ))}
        </>
      )}
    </main>
  );
}