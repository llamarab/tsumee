"use client";

import { useState, type ReactNode } from "react";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import {
  Alert02Icon,
  Settings02Icon,
  Tick02Icon,
  UserAdd01Icon,
  UserGroupIcon,
} from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import LauncherTile from "@/components/LauncherTile";
import MembersDialog from "./MembersDialog";
import { useInviteLink } from "./useInviteLink";

/**
 * グループ名の右端に出すランチャー(ブロックのアイコンのボタン)。
 * 押すと「メンバー」「招待」「編集」のタイルが並んだパネルが開く。
 */
export default function GroupMenu({
  groupId,
  inviteCode,
  isAdmin,
  memberCount,
  memberList,
}: {
  groupId: number;
  /** 既にある招待コード。無ければ null(最初にコピーするときに作る) */
  inviteCode: string | null;
  /** 管理者だけ「編集」を出す */
  isAdmin: boolean;
  memberCount: number;
  /** メンバー一覧の中身(サーバー側で組み立てたもの) */
  memberList: ReactNode;
}) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isMembersOpen, setIsMembersOpen] = useState(false);
  const invite = useInviteLink(groupId, inviteCode);

  const inviteLabel =
    invite.status === "copied"
      ? "コピーしました"
      : invite.status === "failed"
        ? "もう一度"
        : "招待";

  return (
    <>
      <Popover open={isMenuOpen} onOpenChange={setIsMenuOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label="グループのメニュー"
            title="グループのメニュー"
            className="shrink-0"
          >
            <ToyBrickIcon />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-auto p-2">
          <div className="grid grid-cols-3 gap-1">
            <LauncherTile
              visual={<TileIcon icon={UserGroupIcon} />}
              label="メンバー"
              title={`メンバー(${memberCount}人)`}
              onClick={() => {
                // パネルを閉じてから、メンバーのダイアログを開く
                setIsMenuOpen(false);
                setIsMembersOpen(true);
              }}
            />
            {/* コピーの結果はタイルのアイコンと文字で知らせるので、パネルは閉じない */}
            <LauncherTile
              visual={
                <TileIcon
                  icon={
                    invite.status === "copied"
                      ? Tick02Icon
                      : invite.status === "failed"
                        ? Alert02Icon
                        : UserAdd01Icon
                  }
                />
              }
              label={inviteLabel}
              title={
                invite.status === "failed"
                  ? "コピーできませんでした。もう一度押してください"
                  : "招待リンクをコピー"
              }
              tone={
                invite.status === "copied"
                  ? "success"
                  : invite.status === "failed"
                    ? "error"
                    : undefined
              }
              disabled={invite.status === "working"}
              onClick={invite.copy}
            />
            {isAdmin && (
              <LauncherTile
                visual={<TileIcon icon={Settings02Icon} />}
                label="編集"
                title="グループを編集"
                href={`/groups/${groupId}/edit`}
              />
            )}
          </div>
          {/* 読み上げソフト向けに、コピーの結果を伝える */}
          <span className="sr-only" aria-live="polite">
            {invite.status === "copied"
              ? "招待リンクをコピーしました"
              : invite.status === "failed"
                ? "コピーできませんでした"
                : ""}
          </span>
        </PopoverContent>
      </Popover>

      <MembersDialog
        count={memberCount}
        open={isMembersOpen}
        onOpenChange={setIsMembersOpen}
      >
        {memberList}
      </MembersDialog>
    </>
  );
}

// タイルの丸の中に出すアイコン
function TileIcon({ icon }: { icon: IconSvgElement }) {
  return <HugeiconsIcon icon={icon} className="size-5" />;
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
