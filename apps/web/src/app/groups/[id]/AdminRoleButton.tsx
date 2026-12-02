"use client";

import ConfirmDialog from "@/components/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { setAdminRole } from "./actions";
import { useMemberAction } from "./useGroupMembers";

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
  // 切り替えに成功したら、メンバー一覧(React Query のキャッシュ)を取り直す
  const action = useMemberAction(
    groupId,
    setAdminRole,
    isAdmin ? `${username}さんを管理者から外しました` : `${username}さんを管理者にしました`,
  );

  return (
    <span>
      <ConfirmDialog
        trigger={<Button variant="outline">{isAdmin ? "管理者を外す" : "管理者にする"}</Button>}
        title={
          isAdmin
            ? `「${username}」さんを管理者から外しますか?`
            : `「${username}」さんを管理者にしますか?`
        }
        description={
          isAdmin
            ? "一般メンバーに戻ります。"
            : "グループの編集、メンバーの除名、ほかの人の投稿をグループから外すことができるようになります。"
        }
        confirmLabel={isAdmin ? "外す" : "管理者にする"}
        confirmVariant={isAdmin ? "destructive" : "default"}
        action={action}
      >
        <input type="hidden" name="groupId" value={groupId} />
        <input type="hidden" name="userId" value={userId} />
        <input type="hidden" name="role" value={isAdmin ? "member" : "admin"} />
      </ConfirmDialog>
    </span>
  );
}
