"use client";

import type { ReactNode } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { UserGroupIcon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

/**
 * 「メンバー(人数)」ボタンを押すとメンバー一覧を開くダイアログ。
 * 一覧の中身(管理者の切り替え・除名ボタンを含む)はサーバー側で組み立てて children で受け取る。
 * 除名などをしたあとも、ダイアログは開いたまま一覧だけが更新される。
 */
export default function MembersDialog({
  count,
  children,
}: {
  count: number;
  children: ReactNode;
}) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline">
          <HugeiconsIcon icon={UserGroupIcon} />
          メンバー({count})
        </Button>
      </DialogTrigger>
      {/* ダイアログの標準は小さめ(text-xs・max-w-sm)なので、一覧が読みやすいよう大きくしている */}
      <DialogContent className="sm:max-w-lg p-6 gap-5 text-sm">
        <DialogHeader>
          <DialogTitle className="text-lg">メンバー({count})</DialogTitle>
          <DialogDescription className="sr-only">
            このグループに参加しているメンバーの一覧です
          </DialogDescription>
        </DialogHeader>
        {/* 人数が多くても画面からはみ出さないよう、一覧だけスクロールさせる */}
        <div className="max-h-[60vh] overflow-y-auto">{children}</div>
      </DialogContent>
    </Dialog>
  );
}
