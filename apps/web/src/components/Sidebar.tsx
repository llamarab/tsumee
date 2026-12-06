import { getCurrentUser } from "@/lib/session";
import { getMyGroups } from "@/lib/groups";
import AccountDialog from "./AccountDialog";
import AddGroupMenu from "./AddGroupMenu";
import Link from "next/link";
import { Avatar, AvatarFallback, AvatarGroup, AvatarGroupCount } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { HugeiconsIcon } from "@hugeicons/react";
import { Home01Icon, NoteIcon, UserGroupIcon } from "@hugeicons/core-free-icons";
import { emphasisText } from "@/lib/textStyles";

// サイドバーの文字の見た目は2種類にする。
// カテゴリ(記事を書く・投稿一覧・グループ)は、一回り大きい太字で字間を広げ、見出しらしくする
const categoryText = cn("text-base", emphasisText);
// グループ名などふつうの文字は、太字にせず字間も広げない(カテゴリとの差をはっきりさせ、読みやすくする)
const sidebarText = "text-sm font-medium text-foreground/80";

// サイドバーのカテゴリ(記事を書く・投稿一覧・グループ)のリンクの見た目
const navLinkClass = cn(
  categoryText,
  "-mx-2 flex items-center gap-1.5 rounded-lg px-2 py-1.5 no-underline transition-colors outline-none hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-ring/50",
);

// マウスを乗せると、中身(アイコンと文字)が少しだけ右へずれる(投稿一覧の行と同じ動き)。背景は動かさない
const nudgeOnHover =
  "*:transition-transform *:duration-200 *:ease-out hover:*:translate-x-0.5 motion-reduce:*:transition-none motion-reduce:hover:*:translate-x-0";
const navInnerClass = "flex items-center gap-1.5";

// グループの行に出す、参加している人のアイコンの最大数(これより多いと「+人数」にまとめる)
const MAX_MEMBER_ICONS = 4;

export default async function Sidebar() {
  const user = await getCurrentUser();

  // ログインしていない人には、サイドバーの形(枠とサイトアイコン)と、ログインのボタンだけを出す
  // (グループなどは、ログインした人の情報なので出さない)
  if (!user) {
    return (
      <aside className="box-border w-80 shrink-0 border-r border-sidebar-border bg-sidebar p-6 text-sidebar-foreground">
        <div className="flex items-center justify-between">
          <Link href="/" className={cn(sidebarText, "rounded-lg bg-card px-4 py-2 no-underline")}>
            サイトアイコン
          </Link>
          <Button asChild size="sm">
            <Link href="/login">ログイン</Link>
          </Button>
        </div>
      </aside>
    );
  }

  // 参加しているグループ(メンバーの名前つき)
  const groups = await getMyGroups();

  return (
    <aside className="box-border w-80 shrink-0 border-r border-sidebar-border bg-sidebar p-6 text-sidebar-foreground">
      <div className="mb-6 flex items-center justify-between">
        <Link href="/home" className={cn(sidebarText, "rounded-lg bg-card px-4 py-2 no-underline")}>
          サイトアイコン
        </Link>
        <AccountDialog username={user.username} email={user.email} />
      </div>

      {/*
        記事を書く・投稿一覧へのリンク。下の「グループ」も同じ見た目にそろえる。
        ホバーの背景が文字の左端より外に広がるよう、負の余白で文字の位置は見出しと合わせている
      */}
      <nav className="mb-0.5 flex flex-col gap-0.5">
        <Link href="/home" className={cn(navLinkClass, nudgeOnHover)}>
          <span className={navInnerClass}>
            <HugeiconsIcon
              icon={Home01Icon}
              strokeWidth={2}
              className="size-4.5"
              aria-hidden="true"
            />
            記事を書く
          </span>
        </Link>
        {/* 自分が書いた記事の一覧ページ */}
        <Link href="/posts" className={cn(navLinkClass, nudgeOnHover)}>
          <span className={navInnerClass}>
            <HugeiconsIcon
              icon={NoteIcon}
              strokeWidth={2}
              className="size-4.5"
              aria-hidden="true"
            />
            投稿一覧
          </span>
        </Link>
      </nav>

      {/*
        「グループ」は押せない見出し(h2)。下に参加中のグループが並ぶ。
        (押したら参加中のグループの詳細を出す予定だが、出す内容が決まるまでは見出しだけにしておく)
        マウスを乗せると、記事を書く・投稿一覧と同じように背景の色が変わり、右端に＋ボタン(作成・招待)が出る。
        ＋ボタンは、キーボードで選んだときやメニューを開いている間も出したままにする
      */}
      <h2
        className={cn(
          categoryText,
          "group/heading m-0 -mx-2 mb-2 flex items-center gap-1.5 rounded-lg px-2 py-1.5 transition-colors hover:bg-sidebar-accent has-[[aria-expanded=true]]:bg-sidebar-accent hover-frame:ring-1 hover-frame:ring-hover-border hover-frame:ring-inset",
        )}
      >
        <HugeiconsIcon
          icon={UserGroupIcon}
          strokeWidth={2}
          className="size-4.5"
          aria-hidden="true"
        />
        <span className="flex-1">グループ</span>
        <AddGroupMenu className="opacity-0 transition-opacity group-hover/heading:opacity-100 focus-visible:opacity-100 aria-expanded:opacity-100" />
      </h2>

      {groups.length === 0 ? (
        <p className={sidebarText}>まだ参加しているグループがありません</p>
      ) : (
        <div className="flex flex-col gap-0.5">
          {groups.map((g) => (
            <Link
              key={g.id}
              href={`/groups/${g.id}`}
              // ふだんは白(サイドバーと同じ色)、ホバーしたらごく薄い橙に変える
              className={cn(
                "flex items-center gap-2 rounded-lg bg-card px-2 py-1.5 text-inherit no-underline transition-colors outline-none hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-ring/50",
                nudgeOnHover,
              )}
            >
              <Avatar size="sm">
                <AvatarFallback className="bg-avatar text-xs text-foreground">
                  {g.name.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <p className={cn(sidebarText, "m-0 min-w-0 flex-1 truncate")}>{g.name}</p>
              {/*
                参加している人のアイコンを、名前の右に少し重ねて並べる(行の高さを増やさないため)。
                多いときは先頭の数人だけ出し、残りは「+人数」にまとめる
              */}
              <AvatarGroup className="shrink-0 -space-x-1.5 *:data-[slot=avatar]:ring-card">
                {g.memberNames.slice(0, MAX_MEMBER_ICONS).map((name, i) => (
                  <Avatar key={i} title={name} className="size-5">
                    <AvatarFallback className="text-[10px] text-foreground">
                      {name.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                ))}
                {g.memberNames.length > MAX_MEMBER_ICONS && (
                  <AvatarGroupCount className="size-5 text-[9px] ring-card">
                    +{g.memberNames.length - MAX_MEMBER_ICONS}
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
