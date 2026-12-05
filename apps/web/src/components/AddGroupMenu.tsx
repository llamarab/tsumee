"use client";

import { useState } from "react";
import Link from "next/link";
import { goToInviteCode } from "@/app/groups/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { HugeiconsIcon } from "@hugeicons/react";
import { PlusSignIcon } from "@hugeicons/core-free-icons";
import { cn } from "@/lib/utils";

const itemClass =
  "block w-full rounded-md px-2 py-1.5 text-left text-sm text-inherit no-underline transition-colors hover:bg-accent hover-frame:ring-1 hover-frame:ring-hover-border hover-frame:ring-inset outline-none focus-visible:bg-accent";

/**
 * サイドバーの「グループ」の右に出す＋ボタン。押すと「作成」「参加」を選べる。
 * - 作成: グループ作成ページ(/groups/new)をメイン画面に開く
 * - 参加: その場で招待コードの入力欄に切り替わる
 * 入力欄を含むので DropdownMenu ではなく Popover を使う
 * (DropdownMenu はキー操作で項目を選ぶ部品で、入力欄と操作がぶつかるため)
 */
export default function AddGroupMenu({ className }: { className?: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const [view, setView] = useState<"menu" | "invite">("menu");

  function handleOpenChange(open: boolean) {
    setIsOpen(open);
    // 開き直したときは、いつも「作成」「参加」の選択から始める
    if (open) setView("menu");
  }

  return (
    <Popover open={isOpen} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label="グループを追加"
          className={cn(
            "rounded-md text-foreground/60 hover:bg-card hover:text-foreground aria-expanded:bg-card hover-frame:ring-1 hover-frame:ring-hover-border hover-frame:ring-inset",
            className,
          )}
        >
          <HugeiconsIcon
            icon={PlusSignIcon}
            strokeWidth={2}
            className="size-4"
            aria-hidden="true"
          />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className={cn("p-1.5", view === "menu" ? "w-24" : "w-60 p-3")}>
        {view === "menu" ? (
          <div className="grid gap-0.5">
            <Link href="/groups/new" onClick={() => setIsOpen(false)} className={itemClass}>
              作成
            </Link>
            <button type="button" onClick={() => setView("invite")} className={itemClass}>
              参加
            </button>
          </div>
        ) : (
          <form action={goToInviteCode} onSubmit={() => setIsOpen(false)} className="grid gap-1.5">
            <Label htmlFor="invite-code" className="text-muted-foreground">
              招待コードで参加
            </Label>
            <Input
              type="text"
              id="invite-code"
              name="code"
              required
              autoFocus
              placeholder="招待コードを入力"
            />
            <Button type="submit" className="w-full">
              参加する
            </Button>
          </form>
        )}
      </PopoverContent>
    </Popover>
  );
}
