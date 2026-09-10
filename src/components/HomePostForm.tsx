"use client";

import { useActionState } from "react";
import { createPost, type CreatePostState } from "@/lib/postActions";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { GroupToggleCheckbox } from "@/components/GroupToggleCheckbox";

const initialState: CreatePostState = { message: "" };

export default function HomePostForm({
  groups,
}: {
  groups: { id: number; name: string }[];
}) {
  const [state, formAction, pending] = useActionState(createPost, initialState);

  return (
    <form action={formAction}>
      <div>
        <label>投稿先グループ(複数選択可)</label>
        <div className="flex flex-wrap gap-2 mt-1">
          {groups.map((g) => (
            <GroupToggleCheckbox
              key={g.id}
              name="groupIds"
              value={String(g.id)}
              label={g.name}
            />
          ))}
        </div>
      </div>
      <div>
        <label htmlFor="title">タイトル</label>
        <Input id="title" name="title" required maxLength={255} />
      </div>
      <div>
        <label htmlFor="body">本文</label>
        <Textarea id="body" name="body" required rows={6} />
      </div>
      {state?.message && <p aria-live="polite">{state.message}</p>}
      <button type="submit" disabled={pending}>
        {pending ? "投稿中..." : "投稿する"}
      </button>
    </form>
  );
}