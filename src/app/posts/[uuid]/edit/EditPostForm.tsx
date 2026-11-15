"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
    <main className="max-w-125 mx-auto my-10">
      <h1>投稿を編集</h1>
      <form action={formAction} className="grid gap-4">
        <input type="hidden" name="uuid" value={uuid} />
        <div className="grid gap-1.5">
          <Label htmlFor="title">タイトル</Label>
          <Input type="text" id="title" name="title" defaultValue={title} required maxLength={255} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="body">本文</Label>
          <Textarea id="body" name="body" defaultValue={body} required rows={10} />
        </div>
        {state?.message && (
          <p className="text-sm text-destructive" aria-live="polite">
            {state.message}
          </p>
        )}
        <Button type="submit" disabled={pending}>
          {pending ? "更新中..." : "更新する"}
        </Button>
      </form>
    </main>
  );
}
