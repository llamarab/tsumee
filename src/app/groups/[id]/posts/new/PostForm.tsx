"use client";

import { useActionState } from "react";
import { createPost, type CreatePostState } from "./actions";

const initialState: CreatePostState = { message: "" };

export default function PostForm({ groupId }: { groupId: number }) {
  const [state, formAction, pending] = useActionState(createPost, initialState);

  return (
    <main style={{ maxWidth: 500, margin: "40px auto" }}>
      <h1>新しい投稿</h1>
      <form action={formAction}>
        <input type="hidden" name="groupId" value={groupId} />
        <div>
          <label htmlFor="title">タイトル</label>
          <input type="text" id="title" name="title" required maxLength={255} />
        </div>
        <div>
          <label htmlFor="body">本文</label>
          <textarea id="body" name="body" required rows={10} />
        </div>
        {state?.message && <p aria-live="polite">{state.message}</p>}
        <button type="submit" disabled={pending}>
          {pending ? "投稿中..." : "投稿する"}
        </button>
      </form>
    </main>
  );
}