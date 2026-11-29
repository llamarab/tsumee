import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import AccountDialog from "./AccountDialog";
import AddGroupMenu from "./AddGroupMenu";
import Link from "next/link";
import { Avatar, AvatarFallback, AvatarGroup, AvatarGroupCount } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { HugeiconsIcon } from "@hugeicons/react";
import { Home01Icon, NoteIcon, UserGroupIcon } from "@hugeicons/core-free-icons";

// サイドバーの文字の見た目は2種類にする。
// カテゴリ(ホーム・投稿一覧・グループ)は、一回り大きい太字で字間を広げ、見出しらしくする
const categoryText = "text-base font-bold tracking-wider text-foreground/75";
// グループ名などふつうの文字は、太字にせず字間も広げない(カテゴリとの差をはっきりさせ、読みやすくする)
const sidebarText = "text-sm font-medium text-foreground/80";

// サイドバーのカテゴリ(ホーム・投稿一覧・グループ)のリンクの見た目
const navLinkClass = cn(
  categoryText,
  "-mx-2 flex items-center gap-1.5 rounded-lg px-2 py-1.5 no-underline transition-colors hover:bg-sidebar-accent outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
);

// グループの行に出す、参加している人のアイコンの最大数(これより多いと「+人数」にまとめる)
const MAX_MEMBER_ICONS = 4;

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
        ホーム・投稿一覧へのリンク。下の「グループ」も同じ見た目にそろえる。
        ホバーの背景が文字の左端より外に広がるよう、負の余白で文字の位置は見出しと合わせている
      */}
      <nav className="mb-0.5 flex flex-col gap-0.5">
        <Link href="/home" className={navLinkClass}>
          <HugeiconsIcon icon={Home01Icon} strokeWidth={2} className="size-4.5" aria-hidden="true" />
          ホーム
        </Link>
        {/* 自分が書いた記事の一覧ページ */}
        <Link href="/posts" className={navLinkClass}>
          <HugeiconsIcon icon={NoteIcon} strokeWidth={2} className="size-4.5" aria-hidden="true" />
          投稿一覧
        </Link>
      </nav>

      {/*
        「グループ」は押せない見出し(h2)。下に参加中のグループが並ぶ。
        (押したら参加中のグループの詳細を出す予定だが、出す内容が決まるまでは見出しだけにしておく)
        マウスを乗せると、ホーム・投稿一覧と同じように背景の色が変わり、右端に＋ボタン(作成・招待)が出る。
        ＋ボタンは、キーボードで選んだときやメニューを開いている間も出したままにする
      */}
      <h2
        className={cn(
          categoryText,
          "group/heading m-0 -mx-2 mb-2 flex items-center gap-1.5 rounded-lg px-2 py-1.5 transition-colors hover:bg-sidebar-accent has-[[aria-expanded=true]]:bg-sidebar-accent"
        )}
      >
        <HugeiconsIcon icon={UserGroupIcon} strokeWidth={2} className="size-4.5" aria-hidden="true" />
        <span className="flex-1">グループ</span>
        <AddGroupMenu className="opacity-0 transition-opacity group-hover/heading:opacity-100 focus-visible:opacity-100 aria-expanded:opacity-100" />
      </h2>

      {memberships.length === 0 ? (
        <p className={sidebarText}>まだ参加しているグループがありません</p>
      ) : (
        <div className="flex flex-col gap-0.5">
          {memberships.map((m) => (
            <Link
              key={String(m.groupId)}
              href={`/groups/${m.groupId}`}
              // ふだんは白(サイドバーと同じ色)、ホバーしたらごく薄い橙に変える
              className="flex items-center gap-2 bg-card rounded-lg px-2 py-1.5 no-underline text-inherit transition-colors hover:bg-sidebar-accent outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              <Avatar size="sm">
                <AvatarFallback className="bg-avatar text-foreground text-xs">
                  {m.group.name.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <p className={cn(sidebarText, "m-0 flex-1 min-w-0 truncate")}>{m.group.name}</p>
              {/*
                参加している人のアイコンを、名前の右に少し重ねて並べる(行の高さを増やさないため)。
                多いときは先頭の数人だけ出し、残りは「+人数」にまとめる
              */}
              <AvatarGroup className="-space-x-1.5 shrink-0 *:data-[slot=avatar]:ring-card">
                {m.group.memberships.slice(0, MAX_MEMBER_ICONS).map((mem) => (
                  <Avatar key={mem.id} title={mem.user.username} className="size-5">
                    <AvatarFallback className="text-[10px] text-foreground">
                      {mem.user.username.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                ))}
                {m.group.memberships.length > MAX_MEMBER_ICONS && (
                  <AvatarGroupCount className="size-5 text-[9px] ring-card">
                    +{m.group.memberships.length - MAX_MEMBER_ICONS}
                  </AvatarGroupCount>
                )}
              </AvatarGroup>
            </Link>
          ))}
        </div>
      )}
    </aside>
  );
}
