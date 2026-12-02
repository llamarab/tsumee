"use client";

import { Button } from "@/components/ui/button";
import { useConfirm } from "@/stores/confirmStore";
import { leaveGroup } from "./actions";

export default function LeaveGroupButton({
  groupId,
  groupName,
}: {
  groupId: number;
  groupName: string;
}) {
  const confirm = useConfirm();

  return (
    <div className="mt-5">
      <Button
        variant="outline"
        onClick={() =>
          confirm({
            title: `「${groupName}」から抜けますか?`,
            description: (
              <>
                あなたがこのグループに投稿した記事は、このグループから外れます。
                他のグループにも公開している記事は、そちらでは引き続き公開されます。
                どこにも公開されていない記事は、あなただけが見られる非公開の投稿になります。
              </>
            ),
            confirmLabel: "抜ける",
            action: leaveGroup,
            children: <input type="hidden" name="groupId" value={groupId} />,
          })
        }
      >
        このグループを抜ける
      </Button>
    </div>
  );
}
