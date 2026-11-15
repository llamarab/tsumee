"use client";

import ConfirmDialog from "@/components/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { setAdminRole } from "./actions";

// 作成者がメンバーに管理者権限を付与・剥奪するボタン。
// isAdmin が true なら「管理者を外す」、false なら「管理者にする」として動く
export default function AdminRoleButton({
  groupId,
  userId,
  username,
  isAdmin,
}: {
  groupId: number;
  userId: string;
  username: string;
  isAdmin: boolean;
}) {
  return (
    <span className="ml-2">
      <ConfirmDialog
        trigger={
          <Button variant="outline" size="sm">
            {isAdmin ? "管理者を外す" : "管理者にする"}
          </Button>
        }
        title={
          isAdmin
            ? `「${username}」さんを管理者から外しますか?`
            : `「${username}」さんを管理者にしますか?`
        }
        description={
          isAdmin
            ? "一般メンバーに戻ります。"
            : "グループの編集、メンバーの除名、招待コードの発行、グループ内の投稿の編集・削除ができるようになります。"
        }
        confirmLabel={isAdmin ? "外す" : "管理者にする"}
        confirmVariant={isAdmin ? "destructive" : "default"}
        action={setAdminRole}
      >
        <input type="hidden" name="groupId" value={groupId} />
        <input type="hidden" name="userId" value={userId} />
        <input type="hidden" name="role" value={isAdmin ? "member" : "admin"} />
      </ConfirmDialog>
    </span>
  );
}
