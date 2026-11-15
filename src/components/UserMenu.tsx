"use client";

import { useTransition } from "react";
import Link from "next/link";
import { logoutAction } from "@/app/logout/actions";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

export default function UserMenu({ username }: { username: string }) {
  const [isPending, startTransition] = useTransition();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button aria-label="ユーザーメニュー" className="rounded-full cursor-pointer">
          <Avatar className="size-9">
            <AvatarFallback className="bg-avatar text-foreground text-base">
              {username.charAt(0)}
            </AvatarFallback>
          </Avatar>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-40">
        {/* asChild で中身は <Link> のまま、メニュー項目として扱う */}
        <DropdownMenuItem asChild>
          <Link href="/mypage">マイページ</Link>
        </DropdownMenuItem>
        <DropdownMenuItem
          variant="destructive"
          disabled={isPending}
          // メニュー項目はフォームの中に置けないので、サーバーアクションを直接呼ぶ
          onSelect={() => startTransition(() => logoutAction())}
        >
          {isPending ? "ログアウト中..." : "ログアウト"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
