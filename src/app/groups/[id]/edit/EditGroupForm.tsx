"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { updateGroup, type UpdateGroupState } from "./actions";
import PageContainer from "@/components/PageContainer";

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
    <PageContainer size="narrow">
      <h1>グループを編集</h1>
      <form action={formAction} className="grid gap-4">
        <input type="hidden" name="groupId" value={groupId} />
        <div className="grid gap-1.5">
          <Label htmlFor="name">グループ名</Label>
          <Input type="text" id="name" name="name" defaultValue={name} required maxLength={50} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="description">説明(任意)</Label>
          <Textarea id="description" name="description" defaultValue={description} />
        </div>
        {state?.message && (
          <p className="text-sm text-destructive" aria-live="polite">
            {state.message}
          </p>
        )}
        <Button type="submit" disabled={pending}>
          {pending ? "保存中..." : "保存する"}
        </Button>
      </form>
    </PageContainer>
  );
}
