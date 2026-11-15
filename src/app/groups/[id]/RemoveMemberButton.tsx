"use client";

import ConfirmDialog from "@/components/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { removeMember } from "./actions";

export default function RemoveMemberButton({
  groupId,
  userId,
  username,
}: {
  groupId: number;
  userId: string;
  username: string;
}) {
  return (
    <span className="ml-2">
      <ConfirmDialog
        trigger={
          <Button variant="destructive" size="sm">
            除名
          </Button>
        }
        title={`${username}さんをグループから除名しますか?`}
        confirmLabel="除名する"
        action={removeMember}
      >
        <input type="hidden" name="groupId" value={groupId} />
        <input type="hidden" name="userId" value={userId} />
      </ConfirmDialog>
    </span>
  );
}
