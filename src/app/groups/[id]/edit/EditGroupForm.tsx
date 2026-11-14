"use client";

import { useActionState } from "react";
import { updateGroup, type UpdateGroupState } from "./actions";

const initialState: UpdateGroupState = { message: "" };

export default function EditGroupForm({
  groupId,
  name,
  description,
}: {
  groupId: number;
  name: string;
  description: string;
}) {
  const [state, formAction, pending] = useActionState(updateGroup, initialState);

  return (
    <main className="max-w-100 mx-auto my-10">
      <h1>グループを編集</h1>
      <form action={formAction}>
        <input type="hidden" name="groupId" value={groupId} />
        <div>
          <label htmlFor="name">グループ名</label>
          <input type="text" id="name" name="name" defaultValue={name} required maxLength={50} />
        </div>
        <div>
          <label htmlFor="description">説明(任意)</label>
          <textarea id="description" name="description" defaultValue={description} />
        </div>
        {state?.message && <p aria-live="polite">{state.message}</p>}
        <button type="submit" disabled={pending}>
          {pending ? "保存中..." : "保存する"}
        </button>
      </form>
    </main>
  );
}
