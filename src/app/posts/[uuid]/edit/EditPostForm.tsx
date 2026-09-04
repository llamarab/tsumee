"use client";

import { useActionState } from "react";
import { updatePost, type UpdatePostState } from "./actions";

const initialState: UpdatePostState = { message: "" };

export default function EditPostForm({
  uuid,
  title,
  body,
}: {
  uuid: string;
  title: string;
  body: string;
}) {
  const [state, formAction, pending] = useActionState(updatePost, initialState);

  return (
    <main style={{ maxWidth: 500, margin: "40px auto" }}>
      <h1>投稿を編集</h1>
      <form action={formAction}>
        <input type="hidden" name="uuid" value={uuid} />
        <div>
          <label htmlFor="title">タイトル</label>
          <input type="text" id="title" name="title" defaultValue={title} required maxLength={255} />
        </div>
        <div>
          <label htmlFor="body">本文</label>
          <textarea id="body" name="body" defaultValue={body} required rows={10} />
        </div>
        {state?.message && <p aria-live="polite">{state.message}</p>}
        <button type="submit" disabled={pending}>
          {pending ? "更新中..." : "更新する"}
        </button>
      </form>
    </main>
  );
}