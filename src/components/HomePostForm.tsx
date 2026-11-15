"use client";

import { useActionState } from "react";
import { createPost, type CreatePostState } from "@/lib/postActions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { GroupToggleCheckbox } from "@/components/GroupToggleCheckbox";

const initialState: CreatePostState = { message: "" };

export default function HomePostForm({
  groups,
}: {
  groups: { id: number; name: string }[];
}) {
  const [state, formAction, pending] = useActionState(createPost, initialState);

  return (
    <form action={formAction} className="grid gap-4">
      {groups.length === 0 ? (
        // 参加中のグループが無いときは投稿先を選べないので、非公開になることを伝える
        <p className="m-0 text-sm text-muted-foreground">
          グループに参加していないので、この記事はあなただけが見られる非公開の投稿になります。
          グループに参加したあと、記事の「公開範囲を変更」から公開できます。
        </p>
      ) : (
        // 複数のチェックボックスをまとめる見出しなので label ではなく fieldset + legend を使う
        <fieldset>
          <legend className="text-xs/relaxed font-medium leading-none mb-1.5">投稿先グループ(複数選択可)</legend>
          <div className="flex flex-wrap gap-2">
            {groups.map((g) => (
              <GroupToggleCheckbox
                key={g.id}
                name="groupIds"
                value={String(g.id)}
                label={g.name}
              />
            ))}
          </div>
        </fieldset>
      )}
      <div className="grid gap-1.5">
        <Label htmlFor="title">タイトル</Label>
        <Input id="title" name="title" required maxLength={255} className="font-article" />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="body">本文</Label>
        <Textarea id="body" name="body" required rows={6} className="font-article" />
      </div>
      {state?.message && (
        <p className="text-sm text-destructive" aria-live="polite">
          {state.message}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        {pending ? "投稿中..." : "投稿する"}
      </Button>
    </form>
  );
}
