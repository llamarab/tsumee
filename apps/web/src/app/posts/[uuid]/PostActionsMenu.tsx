"use client";

import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Delete02Icon,
  MoreHorizontalIcon,
  PencilEdit02Icon,
  UserGroupIcon,
  UserRemove01Icon,
} from "@hugeicons/core-free-icons";
import { GroupToggleCheckbox } from "@/components/GroupToggleCheckbox";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useConfirm } from "@/stores/confirmStore";
import { deletePost, removePostFromAdminGroups } from "./actions";

type Props =
  // 投稿者本人：編集・公開範囲の変更・削除
  | {
      mode: "author";
      uuid: string;
      title: string;
      /** 開いた一覧の URL(?from=)。削除したあとにそこへ戻す。null なら自分の投稿一覧へ */
      from: string | null;
    }
  // 他人の投稿を見ている管理者：自分が管理者のグループから外すだけ(投稿は消えない)
  | {
      mode: "admin";
      uuid: string;
      title: string;
      /** 外せるグループ(自分が管理者で、この投稿が載っているグループ) */
      groups: { id: string; name: string }[];
      /** 投稿が今載っているグループの数 */
      postGroupCount: number;
    };

/**
 * 記事タイトルの右端に出す「…」メニュー。
 */
export default function PostActionsMenu(props: Props) {
  const { uuid, title } = props;
  // 確認ダイアログはアプリ全体で1つ(layout.tsx の ConfirmDialogHost)。
  // メニューの外にあるので、メニューが閉じてもダイアログは消えない
  const confirm = useConfirm();

  function confirmDelete() {
    confirm({
      title: `「${title}」を削除しますか?`,
      description: "この操作は取り消せません。投稿先のすべてのグループから削除されます。",
      confirmLabel: "削除する",
      action: deletePost,
      children: (
        <>
          <input type="hidden" name="uuid" value={uuid} />
          {props.mode === "author" && props.from && (
            <input type="hidden" name="from" value={props.from} />
          )}
        </>
      ),
    });
  }

  function confirmRemoveFromGroups() {
    if (props.mode !== "admin") return;
    confirm({
      title:
        props.groups.length === 1
          ? `「${title}」を「${props.groups[0].name}」から外しますか?`
          : `「${title}」をどのグループから外しますか?`,
      description: (
        <>
          外したグループのメンバーからは見えなくなります。投稿そのものは削除されず、ほかのグループには残ります。
          {props.groups.length === props.postGroupCount &&
            (props.groups.length === 1
              ? "このグループにしか載っていないため、外すと投稿者だけが見られる非公開の投稿になります。"
              : "すべてのグループから外すと、投稿者だけが見られる非公開の投稿になります。")}
        </>
      ),
      confirmLabel: "外す",
      action: removePostFromAdminGroups,
      children: (
        <>
          <input type="hidden" name="uuid" value={uuid} />
          {props.groups.length === 1 ? (
            <input type="hidden" name="groupIds" value={props.groups[0].id} />
          ) : (
            // 自分が管理者のグループが複数あるときは、外すグループを選ぶ(最初は何も選ばない)
            <div className="flex flex-wrap gap-2">
              {props.groups.map((g) => (
                <GroupToggleCheckbox key={g.id} name="groupIds" value={g.id} label={g.name} />
              ))}
            </div>
          )}
        </>
      ),
    });
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="記事の操作" className="shrink-0">
            <HugeiconsIcon icon={MoreHorizontalIcon} />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          {props.mode === "author" ? (
            <>
              <DropdownMenuItem asChild>
                <Link href={`/posts/${uuid}/edit`}>
                  <HugeiconsIcon icon={PencilEdit02Icon} />
                  編集する
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href={`/posts/${uuid}/visibility`}>
                  <HugeiconsIcon icon={UserGroupIcon} />
                  公開範囲を変更
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={confirmDelete}>
                <HugeiconsIcon icon={Delete02Icon} />
                削除する
              </DropdownMenuItem>
            </>
          ) : (
            <DropdownMenuItem variant="destructive" onSelect={confirmRemoveFromGroups}>
              <HugeiconsIcon icon={UserRemove01Icon} />
              グループから外す
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
