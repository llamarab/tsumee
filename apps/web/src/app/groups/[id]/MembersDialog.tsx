"use client";

import type { ReactNode } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/**
 * メンバー一覧のダイアログ。グループのランチャー(GroupMenu)の「メンバー」から開く。
 * 一覧の中身(管理者の切り替え・除名ボタンを含む)はサーバー側で組み立てて children で受け取る。
 * 除名などをしたあとも、ダイアログは開いたまま一覧だけが更新される。
 */
export default function MembersDialog({
  count,
  open,
  onOpenChange,
  children,
}: {
  count: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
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
