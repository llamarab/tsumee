"use client";

import { useActionState } from "react";
import { createGroup, type CreateGroupState } from "./actions";

const initialState: CreateGroupState = { message: "" };

export default function NewGroupPage() {
  const [state, formAction, pending] = useActionState(createGroup, initialState);

  return (
    <main style={{ maxWidth: 400, margin: "40px auto" }}>
      <h1>新しいグループを作る</h1>
      <form action={formAction}>
        <div>
          <label htmlFor="name">グループ名</label>
          <input type="text" id="name" name="name" required maxLength={50} />
        </div>
        <div>
          <label htmlFor="description">説明(任意)</label>
          <textarea id="description" name="description" />
        </div>
        {state?.message && <p aria-live="polite">{state.message}</p>}
        <button type="submit" disabled={pending}>
          {pending ? "作成中..." : "作成する"}
        </button>
      </form>
    </main>
  );
}