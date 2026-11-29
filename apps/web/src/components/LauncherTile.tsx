"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { Tick02Icon } from "@hugeicons/core-free-icons";
import { cn } from "cn";

/**
 * ランチャー型のパネルに並べる1マス。丸の中にアイコン(または文字)を出し、下に短い名前を出す。
 * グループのランチャー(GroupMenu)と、投稿先グループの選択(GroupPicker)で共通に使う。
 *
 * - href を渡すとリンク、渡さなければボタンになる
 * - selected を渡すと選択式のマスになり、選んでいるときは丸の右上に ✓ が付く
 */
export default function LauncherTile({
  visual,
  label,
  title,
  tone,
  href,
  onClick,
  disabled,
  selected,
}: {
  /** 丸の中に出すもの(アイコンや文字) */
  visual: ReactNode;
  label: string;
  title?: string;
  /** 操作の結果を色で知らせるとき(コピーできた・できなかった など) */
  tone?: "success" | "error";
  href?: string;
  onClick?: () => void;
  disabled?: boolean;
  /** 選択式のマスのとき、選んでいるかどうか */
  selected?: boolean;
}) {
  const isToggle = selected !== undefined;
  const className = cn(
    "flex w-24 flex-col items-center gap-1.5 rounded-lg px-1 py-2.5 text-xs no-underline text-inherit outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/30 disabled:opacity-50",
    tone === "success" && "text-primary",
    tone === "error" && "text-destructive"
  );
  const content = (
    <>
      <span
        className={cn(
          "relative flex size-10 items-center justify-center rounded-full bg-muted transition-colors",
          selected && "bg-foreground/10 ring-1 ring-inset ring-foreground/25"
        )}
      >
        {visual}
        {selected && (
          <span className="absolute -top-1 -right-1 flex size-4.5 items-center justify-center rounded-full bg-primary text-primary-foreground ring-2 ring-popover">
            <HugeiconsIcon icon={Tick02Icon} strokeWidth={2.5} className="size-3" />
          </span>
        )}
      </span>
      {/* 長い名前は「…」で省略する(マウスを乗せると title で全文が出る) */}
      <span className="w-full truncate text-center">{label}</span>
    </>
  );

  if (href) {
    return (
      <Link href={href} title={title ?? label} className={className}>
        {content}
      </Link>
    );
  }
  return (
    <button
      type="button"
      title={title ?? label}
      onClick={onClick}
      disabled={disabled}
      // 選択式のときは、読み上げソフトに「選んでいるか」を伝える
      aria-pressed={isToggle ? selected : undefined}
      className={className}
    >
      {content}
    </button>
  );
}
