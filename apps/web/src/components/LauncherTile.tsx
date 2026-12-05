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
 * - size="sm" を渡すと、ひとまわり小さく表示する(丸の中のアイコンは渡す側で小さくする)
 *
 * 見た目は投稿一覧の上のボタン(toolbarButton.ts)とそろえている。
 * 枠は出さず、ふだんは灰色、マウスを乗せると少し濃く、選んでいるマスは薄い橙の丸と橙の文字にする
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
  size = "default",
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
  /** マスの大きさ。sm は幅 64px・丸 36px(default は幅 96px・丸 44px) */
  size?: "default" | "sm";
}) {
  const isSmall = size === "sm";
  const isToggle = selected !== undefined;
  const className = cn(
    "group/tile flex flex-col items-center rounded-lg px-1 no-underline transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/30 disabled:opacity-50",
    isSmall ? "w-16 gap-1 py-1.5 text-[11px]" : "w-24 gap-1.5 py-2.5 text-xs",
    selected ? "text-primary" : "text-muted-foreground hover:text-foreground",
    tone === "success" && "text-primary hover:text-primary",
    tone === "error" && "text-destructive hover:text-destructive",
  );
  const content = (
    <>
      <span
        className={cn(
          "relative flex items-center justify-center rounded-full transition-colors",
          isSmall ? "size-9" : "size-11",
          selected
            ? "bg-primary/15 group-hover/tile:bg-primary/20"
            : "bg-muted group-hover/tile:bg-foreground/10",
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
