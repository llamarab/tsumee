"use client";

import { useState } from "react";
import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Delete02Icon,
  MoreHorizontalIcon,
  PencilEdit02Icon,
  UserGroupIcon,
} from "@hugeicons/core-free-icons";
import ConfirmDialog from "@/components/ConfirmDialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { deletePost } from "./actions";

/**
 * 記事タイトルの右端に出す「…」メニュー。編集・公開範囲の変更・削除をまとめている。
 * 公開範囲の変更は投稿者本人だけ(管理者には出さない)。
 */
export default function PostActionsMenu({
  uuid,
  title,
  isAuthor,
}: {
  uuid: string;
  title: string;
  isAuthor: boolean;
}) {
  // 削除の確認ダイアログはメニューの外に置き、メニューが閉じてから開く
  // (メニューの中に置くと、メニューが閉じたときにダイアログも一緒に消えるため)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-lg"
            aria-label="記事の操作"
            className="shrink-0"
          >
            <HugeiconsIcon icon={MoreHorizontalIcon} />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-40">
          <DropdownMenuItem asChild>
            <Link href={`/posts/${uuid}/edit`}>
              <HugeiconsIcon icon={PencilEdit02Icon} />
              編集する
            </Link>
          </DropdownMenuItem>
          {isAuthor && (
            <DropdownMenuItem asChild>
              <Link href={`/posts/${uuid}/visibility`}>
                <HugeiconsIcon icon={UserGroupIcon} />
                公開範囲を変更
              </Link>
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            onSelect={() => setIsDeleteOpen(true)}
          >
            <HugeiconsIcon icon={Delete02Icon} />
            削除する
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ConfirmDialog
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        title={`「${title}」を削除しますか?`}
        description="この操作は取り消せません。投稿先のすべてのグループから削除されます。"
        confirmLabel="削除する"
        action={deletePost}
      >
        <input type="hidden" name="uuid" value={uuid} />
      </ConfirmDialog>
    </>
  );
}
