"use client";

import { useActionState } from "react";
import { createPost, type CreatePostState } from "@/lib/postActions";
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"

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
        <label htmlFor="groupId">投稿先グループ</label>
        <Checkbox />
        <select id="groupId" name="groupId" required defaultValue="">
          <option value="" disabled>
            選択してください
          </option>
          {groups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="title">タイトル</label>
        <Input />
      </div>
      <div>
        <label htmlFor="body">本文</label>
        <Textarea />
      </div>
      {state?.message && <p aria-live="polite">{state.message}</p>}
      <button type="submit" disabled={pending}>
        {pending ? "投稿中..." : "投稿する"}
      </button>
    </form>
  );
}