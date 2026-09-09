import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { goToInviteCode } from "./actions";
import HomePostForm from "@/components/HomePostForm";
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
    include: { group: true },
    orderBy: { id: "asc" },
  });

  const groups = memberships.map((m) => ({
    id: Number(m.groupId),
    name: m.group.name,
  }));

  return (
    <main style={{ flex: 1, maxWidth: 600, margin: "40px auto" }}>
      <h1>ホーム</h1>

      <form action={goToInviteCode} style={{ margin: "16px 0" }}>
        <label htmlFor="code">招待コードをお持ちの方</label>
        <input type="text" id="code" name="code" placeholder="招待コードを入力" />
        <button type="submit">参加する</button>
      </form>

      {groups.length === 0 ? (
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
          <h2>新しい記事を書く</h2>
          <HomePostForm groups={groups} />
        </>
      )}
    </main>
  );
}