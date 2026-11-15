"use client";

import { useState } from "react";
import Link from "next/link";
import { goToInviteCode } from "@/app/home/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

// 入力欄を含むので DropdownMenu ではなく Popover を使う
// (DropdownMenu はキー操作で項目を選ぶ部品で、入力欄と操作がぶつかるため)
export default function AddGroupMenu() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="icon-xs"
          aria-label="グループを追加"
          className="rounded-full"
        >
          +
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-56 grid gap-3">
        <Link
          href="/groups/new"
          onClick={() => setIsOpen(false)}
          className="block pb-2 no-underline text-inherit text-sm border-b border-border"
        >
          グループを作成する
        </Link>

        <form action={goToInviteCode} className="grid gap-1.5">
          <Label htmlFor="code" className="text-muted-foreground">
            招待コードで参加
          </Label>
          <Input type="text" id="code" name="code" placeholder="招待コードを入力" />
          <Button type="submit" className="w-full">
            参加する
          </Button>
        </form>
      </PopoverContent>
    </Popover>
  );
}
