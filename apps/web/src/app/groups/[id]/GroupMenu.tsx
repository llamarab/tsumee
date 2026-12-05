"use client";

import { useState } from "react";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import {
  Alert02Icon,
  ArrowLeft01Icon,
  Key01Icon,
  Link01Icon,
  Logout03Icon,
  Settings02Icon,
  Tick02Icon,
  UserAdd01Icon,
  UserGroupIcon,
} from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import LauncherTile from "@/components/LauncherTile";
import { toolbarButtonClass } from "@/components/toolbarButton";
import { cn } from "@/lib/utils";
import { useConfirm } from "@/stores/confirmStore";
import { leaveGroup } from "./actions";
import MembersDialog from "./MembersDialog";
import { useInviteLink, type InviteCopyKind } from "./useInviteLink";

/**
 * グループ名の右端に出すランチャー(ブロックのアイコンのボタン)。
 * 押すと「メンバー」「招待」「編集」「脱退」のタイルが並んだパネルが開く。
 * (「編集」は管理者だけ。「脱退」は作成者以外。作成者はグループを抜けられない)
 * 「招待」を押すと、パネルの中身が「リンク」「コード」(どちらをコピーするか)と「戻る」に切り替わる。
 */
export default function GroupMenu({
  groupId,
  groupName,
  inviteCode,
  isAdmin,
  isOwner,
  memberCount,
}: {
  groupId: number;
  /** 脱退の確認ダイアログに出す */
  groupName: string;
  /** 既にある招待コード。無ければ null(最初にコピーするときに作る) */
  inviteCode: string | null;
  /** 管理者だけ「編集」を出す(メンバー一覧の除名ボタンも) */
  isAdmin: boolean;
  /** 作成者だけ、メンバー一覧に管理者の切り替えボタンを出す */
  isOwner: boolean;
  memberCount: number;
}) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isMembersOpen, setIsMembersOpen] = useState(false);
  // パネルに出すもの。menu: メンバー・招待・編集、invite: リンク・コード・戻る
  const [panel, setPanel] = useState<"menu" | "invite">("menu");
  const invite = useInviteLink(groupId, inviteCode);
  const confirm = useConfirm();

  // 脱退。パネルを閉じてから、確認ダイアログを出す(「抜ける」を押したら脱退する)
  function confirmLeave() {
    setIsMenuOpen(false);
    confirm({
      title: `「${groupName}」から抜けますか?`,
      description: (
        <>
          あなたがこのグループに投稿した記事は、このグループから外れます。
          他のグループにも公開している記事は、そちらでは引き続き公開されます。
          どこにも公開されていない記事は、あなただけが見られる非公開の投稿になります。
        </>
      ),
      confirmLabel: "抜ける",
      action: leaveGroup,
      children: <input type="hidden" name="groupId" value={groupId} />,
    });
  }

  // 「リンク」「コード」のタイルの見た目。コピーの結果は、押したほうのタイルにだけ出す
  function copyTile(kind: InviteCopyKind) {
    const name = kind === "link" ? "リンク" : "コード";
    const status = invite.kind === kind ? invite.status : "idle";
    return (
      <LauncherTile
        size="sm"
        visual={
          <TileIcon
            icon={
              status === "copied"
                ? Tick02Icon
                : status === "failed"
                  ? Alert02Icon
                  : kind === "link"
                    ? Link01Icon
                    : Key01Icon
            }
          />
        }
        label={status === "copied" ? "コピー済み" : status === "failed" ? "もう一度" : name}
        title={
          status === "failed"
            ? "コピーできませんでした。もう一度押してください"
            : kind === "link"
              ? "招待リンクをコピー(開くだけで参加ページへ進めます)"
              : "招待コードをコピー(「＋ → 招待」の入力欄に貼って参加します)"
        }
        tone={status === "copied" ? "success" : status === "failed" ? "error" : undefined}
        disabled={invite.status === "working"}
        onClick={() => invite.copy(kind)}
      />
    );
  }

  return (
    <>
      <Popover
        open={isMenuOpen}
        onOpenChange={(open) => {
          setIsMenuOpen(open);
          // 開き直したときは、いつも「メンバー・招待・編集」から始める
          if (open) setPanel("menu");
        }}
      >
        <PopoverTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label="グループのメニュー"
            title="グループのメニュー"
            // 投稿一覧の上のボタンと同じ見た目(枠なし。開いている間は橙で目立たせる)
            className={cn("shrink-0", toolbarButtonClass(isMenuOpen))}
          >
            <ToyBrickIcon />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-auto p-2">
          {panel === "menu" ? (
            <div className="grid grid-cols-3 gap-1">
              <LauncherTile
                size="sm"
                visual={<TileIcon icon={UserGroupIcon} />}
                label="メンバー"
                title={`メンバー(${memberCount}人)`}
                onClick={() => {
                  // パネルを閉じてから、メンバーのダイアログを開く
                  setIsMenuOpen(false);
                  setIsMembersOpen(true);
                }}
              />
              <LauncherTile
                size="sm"
                visual={<TileIcon icon={UserAdd01Icon} />}
                label="招待"
                title="招待リンク・招待コードをコピー"
                onClick={() => setPanel("invite")}
              />
              {isAdmin && (
                <LauncherTile
                  size="sm"
                  visual={<TileIcon icon={Settings02Icon} />}
                  label="編集"
                  title="グループを編集"
                  href={`/groups/${groupId}/edit`}
                />
              )}
              {!isOwner && (
                <LauncherTile
                  size="sm"
                  visual={<TileIcon icon={Logout03Icon} />}
                  label="脱退"
                  title="このグループを抜ける"
                  onClick={confirmLeave}
                />
              )}
            </div>
          ) : (
            // コピーの結果はタイルのアイコンと文字で知らせるので、パネルは閉じない
            <div className="grid grid-cols-3 gap-1">
              {copyTile("link")}
              {copyTile("code")}
              <LauncherTile
                size="sm"
                visual={<TileIcon icon={ArrowLeft01Icon} />}
                label="戻る"
                title="メニューに戻る"
                onClick={() => setPanel("menu")}
              />
            </div>
          )}
          {/* 読み上げソフト向けに、コピーの結果を伝える */}
          <span className="sr-only" aria-live="polite">
            {invite.status === "copied"
              ? invite.kind === "link"
                ? "招待リンクをコピーしました"
                : "招待コードをコピーしました"
              : invite.status === "failed"
                ? "コピーできませんでした"
                : ""}
          </span>
        </PopoverContent>
      </Popover>

      <MembersDialog
        groupId={groupId}
        count={memberCount}
        isAdmin={isAdmin}
        isOwner={isOwner}
        open={isMembersOpen}
        onOpenChange={setIsMembersOpen}
      />
    </>
  );
}

// タイルの丸の中に出すアイコン(タイルは小さいサイズ(sm)なので、アイコンも小さめ)
function TileIcon({ icon }: { icon: IconSvgElement }) {
  return <HugeiconsIcon icon={icon} className="size-4.5" />;
}

// ランチャーのアイコン(おもちゃのブロック)。
// ProIcons の toy-brick(MIT ライセンス, https://github.com/ProCode-Software/proicons)
function ToyBrickIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.5"
      aria-hidden="true"
    >
      <rect width="18.5" height="13" x="2.75" y="7.25" rx="3" />
      <path d="M5.25 5.25a1.5 1.5 0 0 1 1.5-1.5h2a1.5 1.5 0 0 1 1.5 1.5v2h-5zm8.5 0a1.5 1.5 0 0 1 1.5-1.5h2a1.5 1.5 0 0 1 1.5 1.5v2h-5z" />
    </svg>
  );
}
