import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import AccountDialog from "./AccountDialog";
import Link from "next/link";
import AddGroupMenu from "./AddGroupMenu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { HugeiconsIcon } from "@hugeicons/react";
import { UserGroupIcon } from "@hugeicons/core-free-icons";

export default async function Sidebar() {
  const user = await getCurrentUser();

  if (!user) {
    return null;
  }

  const memberships = await prisma.groupMembership.findMany({
    where: { userId: user.id },
    include: { group: true },
    orderBy: { id: "asc" },
  });

  const myPosts = await prisma.post.findMany({
    where: { authorId: user.id },
    orderBy: { createdAt: "desc" },
    take: 5,
    include: { postGroups: { include: { group: true } } },
  });

  return (
    <aside className="w-80 shrink-0 bg-sidebar text-sidebar-foreground p-6 box-border border-r border-sidebar-border">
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
        {/* 見出しはカテゴリ名らしく小さめにしつつ、アイコンと太字で目立たせる(色は黒を少し薄めたもの) */}
        <h2 className="m-0 flex items-center gap-1.5 text-sm font-bold tracking-wider text-foreground/75">
          <HugeiconsIcon icon={UserGroupIcon} strokeWidth={2} className="size-4" aria-hidden="true" />
          グループ
        </h2>
        <AddGroupMenu />
      </div>

      {memberships.length === 0 ? (
        <p className="text-muted-foreground text-sm">まだ参加しているグループがありません</p>
      ) : (
        <div className="flex flex-col gap-1.5">
          {memberships.map((m) => (
            <Link
              key={String(m.groupId)}
              href={`/groups/${m.groupId}`}
              // ふだんは白(サイドバーと同じ色)、ホバーしたらごく薄い橙に変える
              className="flex items-center gap-2.5 bg-card rounded-xl px-2.5 py-2 no-underline text-inherit transition-colors hover:bg-sidebar-accent outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              <Avatar>
                <AvatarFallback className="bg-avatar text-foreground text-sm">
                  {m.group.name.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <p className="m-0 flex-1 min-w-0 truncate text-sm">{m.group.name}</p>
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
