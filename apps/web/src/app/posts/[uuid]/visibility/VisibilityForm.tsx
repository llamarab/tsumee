"use client";

import { pageTitleText } from "@/lib/textStyles";
import { useActionState } from "react";
import { updateVisibility, type UpdateVisibilityState } from "./actions";
import { GroupToggleCheckbox } from "@/components/GroupToggleCheckbox";
import { Button } from "@/components/ui/button";
import PageContainer from "@/components/PageContainer";

const initialState: UpdateVisibilityState = { message: "" };

export default function VisibilityForm({
  uuid,
  title,
  groups,
  linkedGroupIds,
}: {
  uuid: string;
  title: string;
  groups: { id: number; name: string }[];
  linkedGroupIds: number[];
}) {
  const [state, formAction, pending] = useActionState(updateVisibility, initialState);

  return (
    <PageContainer size="wide">
      <h1 className={pageTitleText}>公開範囲を変更</h1>
      <p className="mt-2">「{title}」を公開するグループを選んでください</p>
      <p className="text-sm text-muted-foreground">
        すべて外すと、あなたにしか見えない非公開の投稿になります
      </p>
      {/* 説明とグループのボタンの間を広めに空ける */}
      <form action={formAction} className="mt-3 grid gap-4">
        <input type="hidden" name="uuid" value={uuid} />
        <div className="flex flex-wrap gap-2">
          {groups.map((g) => (
            <GroupToggleCheckbox
              key={g.id}
              name="groupIds"
              value={String(g.id)}
              label={g.name}
              defaultChecked={linkedGroupIds.includes(g.id)}
            />
          ))}
        </div>
        {state?.message && (
          <p className="text-sm text-destructive" aria-live="polite">
            {state.message}
          </p>
        )}
        <Button type="submit" disabled={pending}>
          {pending ? "保存中..." : "保存する"}
        </Button>
      </form>
    </PageContainer>
  );
}
