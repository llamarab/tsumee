"use client";

import ConfirmDialog from "@/components/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { deletePost } from "./actions";

export default function DeletePostButton({
  uuid,
  title,
}: {
  uuid: string;
  title: string;
}) {
  return (
    <ConfirmDialog
      trigger={<Button variant="destructive">削除する</Button>}
      title={`「${title}」を削除しますか?`}
      description="この操作は取り消せません。投稿先のすべてのグループから削除されます。"
      confirmLabel="削除する"
      action={deletePost}
    >
      <input type="hidden" name="uuid" value={uuid} />
    </ConfirmDialog>
  );
}
