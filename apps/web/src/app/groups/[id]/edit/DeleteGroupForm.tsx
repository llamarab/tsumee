"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useConfirm } from "@/stores/confirmStore";
import { deleteGroup } from "../actions";

export default function DeleteGroupForm({
  groupId,
  groupName,
  soloPostsCount,
  memberCount,
}: {
  groupId: number;
  groupName: string;
  soloPostsCount: number;
  memberCount: number;
}) {
  const confirm = useConfirm();
  // 作成者以外のメンバーがいるときだけ、グループ名の入力を求める
  const requireName = memberCount > 1;

  return (
    <div>
      <Button
        variant="destructive"
        onClick={() =>
          confirm({
            title: `本当に「${groupName}」を削除しますか?`,
            description: "この操作は取り消せません。メンバー・招待コードもすべて削除されます。",
            confirmLabel: "削除する",
            action: deleteGroup,
            children: (
              <>
                <input type="hidden" name="groupId" value={groupId} />
                {soloPostsCount > 0 && (
                  <p className="text-sm">
                    このグループのみに投稿されている記事が{soloPostsCount}
                    件あります。削除後、それらの記事自体は削除されず、投稿者本人のみが閲覧できる非公開の投稿として残ります。
                  </p>
                )}
                {requireName && (
                  <div className="grid gap-1.5">
                    <label htmlFor="confirmName" className="text-sm">
                      確認のため、グループ名「{groupName}」を入力してください
                    </label>
                    <Input id="confirmName" name="confirmName" autoComplete="off" />
                  </div>
                )}
              </>
            ),
          })
        }
      >
        削除
      </Button>
    </div>
  );
}
