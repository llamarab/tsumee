import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import AccountDialog from "./AccountDialog";
import Link from "next/link";
import AddGroupMenu from "./AddGroupMenu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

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
    include: { postGroups: { include: { group: true } } },
  });

  return (
    <aside className="w-80 shrink-0 bg-sidebar text-sidebar-foreground p-6 box-border">
      <div className="flex justify-between items-center mb-6">
        <Link
          href="/home"
          className="bg-card rounded-lg px-4 py-2 no-underline text-inherit text-sm"
        >
          サイトアイコン
        </Link>
        <AccountDialog
          username={user.username}
          email={user.email}
          postListView={user.postListView}
        />
      </div>

      <div className="flex justify-between items-center mb-2">
        <h2 className="text-base m-0">参加中のグループ</h2>
        <AddGroupMenu />
      </div>

      {memberships.length === 0 ? (
        <p className="text-muted-foreground text-sm">まだ参加しているグループがありません</p>
      ) : (
        <div className="flex flex-col gap-3">
          {memberships.map((m) => (
            <Link
              key={String(m.groupId)}
              href={`/groups/${m.groupId}`}
              // ホバーしたら薄い橙(サイドバーの背景より一段濃い色)に変える
              className="flex items-center gap-3 bg-card rounded-2xl p-3 no-underline text-inherit transition-colors hover:bg-sidebar-accent outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              <Avatar size="lg">
                <AvatarFallback className="bg-avatar text-foreground text-base">
                  {m.group.name.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="m-0 text-sm">{m.group.name}</p>
                <div className="flex gap-1 mt-1.5">
                  {m.group.memberships.map((mem) => (
                    <Avatar key={mem.id} title={mem.user.username} className="size-5">
                      <AvatarFallback className="text-[10px] text-foreground">
                        {mem.user.username.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                  ))}
                </div>
              </div>
              <span>→</span>
            </Link>
          ))}
        </div>
      )}

      <h2 className="text-base mt-6 mb-2">自分が書いた記事</h2>
      {myPosts.length === 0 ? (
        <p className="text-muted-foreground text-sm">まだ記事を書いていません</p>
      ) : (
        <ul className="list-none p-0">
          {myPosts.map((post) => (
            <li key={post.id} className="mb-2">
              <Link href={`/posts/${post.uuid}`} className="no-underline text-inherit">
                <p className="m-0 text-sm">{post.title}</p>
                <p className="m-0 text-xs text-muted-foreground">
                  {post.postGroups.length > 0
                    ? post.postGroups.map((pg) => pg.group.name).join("・")
                    : "非公開の投稿"}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}
