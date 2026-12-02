"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import AdminRoleButton from "./AdminRoleButton";
import RemoveMemberButton from "./RemoveMemberButton";
import { useGroupMembers } from "./useGroupMembers";

/**
 * メンバー一覧のダイアログ。グループのランチャー(GroupMenu)の「メンバー」から開く。
 *
 * 一覧は開いたときにブラウザ側で取る(React Query。ページの表示は SSR、ここだけ CSR)。
 * 取っている間は Skeleton を出す。除名などをしたあとも、ダイアログは開いたまま一覧だけが更新される。
 */
export default function MembersDialog({
  groupId,
  count,
  isAdmin,
  isOwner,
  open,
  onOpenChange,
}: {
  groupId: number;
  /** 人数(見出し用。ページを表示したときの値) */
  count: number;
  /** 自分が管理者か(除名ボタンを出す) */
  isAdmin: boolean;
  /** 自分が作成者か(管理者の切り替えボタンを出す) */
  isOwner: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const {
    data: members,
    isPending,
    isError,
    error,
    refetch,
    isFetching,
  } = useGroupMembers(groupId, open);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* ダイアログの標準は小さめ(text-xs・max-w-sm)なので、一覧が読みやすいよう大きくしている */}
      <DialogContent className="gap-5 p-6 text-sm sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-lg">メンバー({members?.length ?? count})</DialogTitle>
          <DialogDescription className="sr-only">
            このグループに参加しているメンバーの一覧です
          </DialogDescription>
        </DialogHeader>
        {/* 人数が多くても画面からはみ出さないよう、一覧だけスクロールさせる */}
        <div className="max-h-[60vh] overflow-y-auto">
          {isPending ? (
            <MembersSkeleton />
          ) : isError ? (
            <div className="flex flex-col items-start gap-3 py-3">
              <p className="text-destructive">{error.message}</p>
              <Button variant="outline" onClick={() => refetch()} disabled={isFetching}>
                もう一度読み込む
              </Button>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {members.map((m) => (
                <li key={m.userId} className="flex flex-wrap items-center gap-2 py-3">
                  <span className="mr-auto text-base">
                    {m.username}
                    <span className="ml-1 text-sm text-muted-foreground">
                      {m.isOwner ? "(作成者)" : m.role === "admin" && "(管理者)"}
                    </span>
                  </span>
                  {isOwner && !m.isMe && (
                    <AdminRoleButton
                      groupId={groupId}
                      userId={m.userId}
                      username={m.username}
                      isAdmin={m.role === "admin"}
                    />
                  )}
                  {isAdmin && m.role !== "admin" && !m.isMe && (
                    <RemoveMemberButton groupId={groupId} userId={m.userId} username={m.username} />
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// 読み込み中に出す、一覧の形だけの仮の表示(3行)
function MembersSkeleton() {
  return (
    <ul className="divide-y divide-border" aria-label="読み込み中">
      {[0, 1, 2].map((i) => (
        <li key={i} className="flex items-center gap-2 py-3">
          <Skeleton className="mr-auto h-5 w-32" />
          <Skeleton className="h-8 w-16" />
        </li>
      ))}
    </ul>
  );
}
