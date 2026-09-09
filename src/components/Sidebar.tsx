import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import UserMenu from "./UserMenu";
import Link from "next/link";

export default async function Sidebar() {
  const user = await getCurrentUser();

  if (!user) {
    return null;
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
    orderBy: { id: "asc" },
  });

  const myPosts = await prisma.post.findMany({
    where: { authorId: user.id },
    orderBy: { createdAt: "desc" },
    take: 5,
    include: { group: true },
  });

  return (
    <aside
      style={{
        width: 320,
        flexShrink: 0,
        background: "#f7e9ec",
        padding: 24,
        boxSizing: "border-box",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <Link
          href="/home"
          style={{ background: "white", borderRadius: 8, padding: "8px 16px", textDecoration: "none", color: "inherit", fontSize: 14 }}
        >
          サイトアイコン
        </Link>
        <UserMenu username={user.username} />
      </div>

      <h2 style={{ fontSize: 16 }}>参加中のグループ</h2>
      {memberships.length === 0 ? (
        <p style={{ color: "#666", fontSize: 14 }}>まだ参加しているグループがありません</p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {memberships.map((m) => (
            <Link
              key={String(m.groupId)}
              href={`/groups/${m.groupId}`}
              style={{ display: "flex", alignItems: "center", gap: 12, background: "white", borderRadius: 16, padding: 12, textDecoration: "none", color: "inherit" }}
            >
              <div
                style={{ width: 40, height: 40, borderRadius: "50%", background: "#e8d9ee", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, flexShrink: 0 }}
              >
                {m.group.name.charAt(0)}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ margin: 0, fontWeight: "bold", fontSize: 14 }}>{m.group.name}</p>
                <div style={{ display: "flex", gap: 4, marginTop: 6 }}>
                  {m.group.memberships.map((mem) => (
                    <div
                      key={mem.id}
                      title={mem.user.username}
                      style={{ width: 20, height: 20, borderRadius: "50%", background: "#ddd", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10 }}
                    >
                      {mem.user.username.charAt(0)}
                    </div>
                  ))}
                </div>
              </div>
              <span>→</span>
            </Link>
          ))}
        </div>
      )}

      <h2 style={{ fontSize: 16, marginTop: 24 }}>自分が書いた記事</h2>
      {myPosts.length === 0 ? (
        <p style={{ color: "#666", fontSize: 14 }}>まだ記事を書いていません</p>
      ) : (
        <ul style={{ listStyle: "none", padding: 0 }}>
          {myPosts.map((post) => (
            <li key={post.id} style={{ marginBottom: 8 }}>
              <Link href={`/posts/${post.uuid}`} style={{ textDecoration: "none", color: "inherit" }}>
                <p style={{ margin: 0, fontSize: 14 }}>{post.title}</p>
                <p style={{ margin: 0, fontSize: 12, color: "#666" }}>{post.group.name}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}