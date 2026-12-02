"use client";

import ConfirmDialog from "@/components/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { removeMember } from "./actions";
import { useMemberAction } from "./useGroupMembers";

export default function RemoveMemberButton({
  groupId,
  userId,
  username,
}: {
  groupId: number;
  userId: string;
  username: string;
}) {
  // 除名に成功したら、メンバー一覧(React Query のキャッシュ)を取り直す
  const action = useMemberAction(groupId, removeMember);

  return (
    <span>
      <ConfirmDialog
        trigger={
          <Button variant="destructive">
            除名
          </Button>
        }
        title={`${username}さんをグループから除名しますか?`}
        confirmLabel="除名する"
        action={action}
      >
        <input type="hidden" name="groupId" value={groupId} />
        <input type="hidden" name="userId" value={userId} />
      </ConfirmDialog>
    </span>
  );
}
