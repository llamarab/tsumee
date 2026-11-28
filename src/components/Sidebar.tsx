import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import AccountDialog from "./AccountDialog";
import Link from "next/link";
import AddGroupMenu from "./AddGroupMenu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { HugeiconsIcon } from "@hugeicons/react";
import { Home01Icon, NoteIcon, UserGroupIcon } from "@hugeicons/core-free-icons";

// サイドバーの文字の見た目。カテゴリ(ホーム・投稿一覧・グループ)に合わせ、サイドバーの文字はすべてこれにそろえる
const sidebarText = "text-sm font-bold tracking-wider text-foreground/75";

// サイドバーのカテゴリ(ホーム・投稿一覧)のリンクの見た目
const navLinkClass = cn(
  sidebarText,
  "-mx-2 flex items-center gap-1.5 rounded-lg px-2 py-1.5 no-underline transition-colors hover:bg-sidebar-accent outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
);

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

  return (
    <aside className="w-80 shrink-0 bg-sidebar text-sidebar-foreground p-6 box-border border-r border-sidebar-border">
      <div className="flex justify-between items-center mb-6">
        <Link
          href="/home"
          className={cn(sidebarText, "bg-card rounded-lg px-4 py-2 no-underline")}
        >
          サイトアイコン
        </Link>
        <AccountDialog
          username={user.username}
          email={user.email}
          postListView={user.postListView}
        />
      </div>

      {/*
        ホーム・投稿一覧へのリンク。「グループ」の見出しと同じ見た目にそろえる。
        ホバーの背景が文字の左端より外に広がるよう、負の余白で文字の位置は見出しと合わせている
      */}
      <nav className="mb-0.5 flex flex-col gap-0.5">
        <Link href="/home" className={navLinkClass}>
          <HugeiconsIcon icon={Home01Icon} strokeWidth={2} className="size-4" aria-hidden="true" />
          ホーム
        </Link>
        {/* 自分が書いた記事の一覧ページ */}
        <Link href="/posts" className={navLinkClass}>
          <HugeiconsIcon icon={NoteIcon} strokeWidth={2} className="size-4" aria-hidden="true" />
          投稿一覧
        </Link>
      </nav>

      {/* ホーム・投稿一覧と同じ高さ(h-8)・間隔で並べ、カテゴリが等間隔に見えるようにする */}
      <div className="flex h-8 justify-between items-center mb-2">
        {/* 見出しはカテゴリ名らしく小さめにしつつ、アイコンと太字で目立たせる(色は黒を少し薄めたもの) */}
        <h2 className={cn(sidebarText, "m-0 flex items-center gap-1.5")}>
          <HugeiconsIcon icon={UserGroupIcon} strokeWidth={2} className="size-4" aria-hidden="true" />
          グループ
        </h2>
        <AddGroupMenu />
      </div>

      {memberships.length === 0 ? (
        <p className={sidebarText}>まだ参加しているグループがありません</p>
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
              <p className={cn(sidebarText, "m-0 flex-1 min-w-0 truncate")}>{m.group.name}</p>
            </Link>
          ))}
        </div>
      )}
    </aside>
  );
}
