import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { goToInviteCode } from "./actions";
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
    include: {
      group: {
        include: {
          memberships: {
            include: { user: true },
            orderBy: { id: "asc" },
          },
        },
      },
    },
  });

  return (
    <main style={{ maxWidth: 600, margin: "40px auto" }}>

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
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {memberships.map((m) => (
              <Link
                key={String(m.groupId)}
                href={`/groups/${m.groupId}`}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 16,
                  border: "1px solid #ccc",
                  borderRadius: 16,
                  padding: 16,
                  textDecoration: "none",
                  color: "inherit",
                }}
              >
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: "50%",
                    background: "#e8d9ee",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 18,
                    flexShrink: 0,
                  }}
                >
                  {m.group.name.charAt(0)}
                </div>

                <div style={{ flex: 1 }}>
                  <p style={{ margin: 0, fontWeight: "bold" }}>{m.group.name}</p>
                  <div style={{ display: "flex", gap: 4, marginTop: 8 }}>
                    {m.group.memberships.map((mem) => (
                      <div
                        key={mem.id}
                        title={mem.user.username}
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: "50%",
                          background: "#ddd",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: 12,
                        }}
                      >
                        {mem.user.username.charAt(0)}
                      </div>
                    ))}
                  </div>
                </div>

                <span style={{ fontSize: 20 }}>→</span>
              </Link>
            ))}
          </div>
        </>
      )}
    </main>
  );
}