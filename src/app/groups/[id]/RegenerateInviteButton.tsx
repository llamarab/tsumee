"use client";

import ConfirmDialog from "@/components/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { createInviteCode } from "./actions";

export default function RegenerateInviteButton({ groupId }: { groupId: number }) {
  return (
    <ConfirmDialog
      trigger={<Button variant="outline">作り直す</Button>}
      title="招待コードを作り直しますか?"
      description={
        <>
          いまのコードは使えなくなります。すでにコードを渡した相手がまだ参加していない場合は、
          新しいコードを渡し直す必要があります。
        </>
      }
      confirmLabel="作り直す"
      action={createInviteCode}
    >
      <input type="hidden" name="groupId" value={groupId} />
    </ConfirmDialog>
  );
}
