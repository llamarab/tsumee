"use client";

import { Button } from "@/components/ui/button";
import { useConfirm } from "@/stores/confirmStore";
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
  const confirm = useConfirm();
  // 除名に成功したら、メンバー一覧(React Query のキャッシュ)を取り直す
  const action = useMemberAction(groupId, removeMember, `${username}さんを除名しました`);

  return (
    <Button
      variant="destructive"
      onClick={() =>
        confirm({
          title: `${username}さんをグループから除名しますか?`,
          confirmLabel: "除名する",
          action,
          children: (
            <>
              <input type="hidden" name="groupId" value={groupId} />
              <input type="hidden" name="userId" value={userId} />
            </>
          ),
        })
      }
    >
      除名
    </Button>
  );
}
