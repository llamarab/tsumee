"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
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
import { cn } from "cn";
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
            <Tile
              icon={UserGroupIcon}
              label="メンバー"
              title={`メンバー(${memberCount}人)`}
              onClick={() => {
                // パネルを閉じてから、メンバーのダイアログを開く
                setIsMenuOpen(false);
                setIsMembersOpen(true);
              }}
            />
            {/* コピーの結果はタイルのアイコンと文字で知らせるので、パネルは閉じない */}
            <Tile
              icon={
                invite.status === "copied"
                  ? Tick02Icon
                  : invite.status === "failed"
                    ? Alert02Icon
                    : UserAdd01Icon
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
              <Tile
                icon={Settings02Icon}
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

// パネルの中の1マス。アイコンを丸で囲み、下に短い名前を出す
function Tile({
  icon,
  label,
  title,
  tone,
  href,
  onClick,
  disabled,
}: {
  icon: IconSvgElement;
  label: string;
  title: string;
  tone?: "success" | "error";
  href?: string;
  onClick?: () => void;
  disabled?: boolean;
}) {
  const className = cn(
    "flex w-20 flex-col items-center gap-1.5 rounded-lg px-1 py-2.5 text-xs no-underline text-inherit outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/30 disabled:opacity-50",
    tone === "success" && "text-primary",
    tone === "error" && "text-destructive"
  );
  const content = (
    <>
      <span className="flex size-10 items-center justify-center rounded-full bg-muted">
        <HugeiconsIcon icon={icon} className="size-5" />
      </span>
      <span className="whitespace-nowrap">{label}</span>
    </>
  );

  if (href) {
    return (
      <Link href={href} title={title} className={className}>
        {content}
      </Link>
    );
  }
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      disabled={disabled}
      className={className}
    >
      {content}
    </button>
  );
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
