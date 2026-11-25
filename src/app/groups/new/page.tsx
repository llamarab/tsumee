"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "cn";
import { articleField, fieldText } from "@/lib/articleStyles";
import { createGroup, type CreateGroupState } from "./actions";
import PageContainer from "@/components/PageContainer";

const initialState: CreateGroupState = { message: "" };

export default function NewGroupPage() {
  const [state, formAction, pending] = useActionState(createGroup, initialState);

  return (
    <PageContainer size="narrow">
      <h1>新しいグループを作る</h1>
      <form action={formAction} className="grid gap-4">
        {/*
          記事の入力欄と同じ見た目(薄い背景・枠なし)にしている。
          見出しは画面には出さず(読み上げ用に残す)、入力欄の中の薄い文字で示す
        */}
        <div>
          <Label htmlFor="name" className="sr-only">グループ名</Label>
          <Input
            type="text"
            id="name"
            name="name"
            required
            maxLength={50}
            placeholder="グループ名"
            className={cn(articleField, fieldText)}
          />
        </div>
        <div>
          <Label htmlFor="description" className="sr-only">説明(任意)</Label>
          <Textarea
            id="description"
            name="description"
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
    </PageContainer>
  );
}
