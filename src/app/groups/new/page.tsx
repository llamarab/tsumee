"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createGroup, type CreateGroupState } from "./actions";
import PageContainer from "@/components/PageContainer";

const initialState: CreateGroupState = { message: "" };

export default function NewGroupPage() {
  const [state, formAction, pending] = useActionState(createGroup, initialState);

  return (
    <PageContainer size="narrow">
      <h1>新しいグループを作る</h1>
      <form action={formAction} className="grid gap-4">
        <div className="grid gap-1.5">
          <Label htmlFor="name">グループ名</Label>
          <Input type="text" id="name" name="name" required maxLength={50} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="description">説明(任意)</Label>
          <Textarea id="description" name="description" />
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
