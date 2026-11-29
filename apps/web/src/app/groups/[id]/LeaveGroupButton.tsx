"use client";

import ConfirmDialog from "@/components/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { leaveGroup } from "./actions";

export default function LeaveGroupButton({
  groupId,
  groupName,
}: {
  groupId: number;
  groupName: string;
}) {
  return (
    <div className="mt-5">
      <ConfirmDialog
        trigger={<Button variant="outline">このグループを抜ける</Button>}
        title={`「${groupName}」から抜けますか?`}
        description={
          <>
            あなたがこのグループに投稿した記事は、このグループから外れます。
            他のグループにも公開している記事は、そちらでは引き続き公開されます。
            どこにも公開されていない記事は、あなただけが見られる非公開の投稿になります。
          </>
        }
        confirmLabel="抜ける"
        action={leaveGroup}
      >
        <input type="hidden" name="groupId" value={groupId} />
      </ConfirmDialog>
    </div>
  );
}
