"use client";

import { useActionState } from "react";
import { updateVisibility, type UpdateVisibilityState } from "./actions";
import { GroupToggleCheckbox } from "@/components/GroupToggleCheckbox";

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
    <main className="max-w-125 mx-auto my-10">
      <h1>公開範囲を変更</h1>
      <p>「{title}」を公開するグループを選んでください</p>
      <p className="text-sm text-[#666]">
        すべて外すと、あなたにしか見えない非公開の投稿になります
      </p>
      <form action={formAction}>
        <input type="hidden" name="uuid" value={uuid} />
        <div className="flex flex-wrap gap-2 mt-1">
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
        {state?.message && <p aria-live="polite">{state.message}</p>}
        <button type="submit" disabled={pending}>
          {pending ? "保存中..." : "保存する"}
        </button>
      </form>
    </main>
  );
}
