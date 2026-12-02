"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "cn";
import { articleField, fieldText } from "@/lib/articleStyles";
import { createGroup, type CreateGroupState } from "../actions";
import { LIMITS } from "@noname/shared/limits";

const initialState: CreateGroupState = { message: "" };

// グループを新しく作るフォーム(グループ作成ページ /groups/new に置く)
export default function CreateGroupForm() {
  const [state, formAction, pending] = useActionState(createGroup, initialState);

  return (
    <form action={formAction} className="grid gap-4">
      {/*
        記事の入力欄と同じ見た目(薄い背景・枠なし)にしている。
        見出しは画面には出さず(読み上げ用に残す)、入力欄の中の薄い文字で示す
      */}
      <div>
        <Label htmlFor="name" className="sr-only">
          グループ名
        </Label>
        <Input
          type="text"
          id="name"
          name="name"
          required
          maxLength={LIMITS.groupName}
          placeholder="グループ名"
          className={cn(articleField, fieldText)}
        />
      </div>
      <div>
        <Label htmlFor="description" className="sr-only">
          説明(任意)
        </Label>
        <Textarea
          id="description"
          name="description"
          maxLength={LIMITS.groupDescription}
          placeholder="説明(任意)"
          className={cn(articleField, fieldText, "min-h-24")}
        />
      </div>
      {state?.message && (
        <p className="text-sm text-destructive" aria-live="polite">
          {state.message}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        {pending ? "作成中..." : "作成する"}
      </Button>
    </form>
  );
}
