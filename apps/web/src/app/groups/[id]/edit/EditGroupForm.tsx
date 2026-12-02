"use client";

import { useActionState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "cn";
import { articleField, fieldText } from "@/lib/articleStyles";
import { updateGroup, type UpdateGroupState } from "./actions";
import PageContainer from "@/components/PageContainer";
import { LIMITS } from "@noname/shared/limits";

const initialState: UpdateGroupState = { message: "" };

export default function EditGroupForm({
  groupId,
  name,
  description,
  deleteButton,
}: {
  groupId: number;
  name: string;
  description: string;
  /** グループの削除ボタン(作成者のときだけ渡される)。保存ボタンの横に並べる */
  deleteButton?: ReactNode;
}) {
  const [state, formAction, pending] = useActionState(updateGroup, initialState);

  return (
    <PageContainer size="narrow">
      <h1>グループを編集</h1>
      <form id="edit-group-form" action={formAction} className="grid gap-4">
        <input type="hidden" name="groupId" value={groupId} />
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
            defaultValue={name}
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
            defaultValue={description}
            placeholder="説明(任意)"
            className={cn(articleField, fieldText, "min-h-24")}
          />
        </div>
        {state?.message && (
          <p className="text-sm text-destructive" aria-live="polite">
            {state.message}
          </p>
        )}
        {/*
          削除は保存のフォームとは別のフォーム(確認ダイアログの中)で送るので、
          ここには置かず、フォームの外で保存ボタンと横に並べる
        */}
        {!deleteButton && (
          <Button type="submit" disabled={pending}>
            {pending ? "保存中..." : "保存"}
          </Button>
        )}
      </form>
      {deleteButton && (
        <div className="mt-4 flex items-center justify-end gap-2">
          {/* form 属性で、外に置いた保存ボタンから上のフォームを送る */}
          <Button type="submit" form="edit-group-form" disabled={pending}>
            {pending ? "保存中..." : "保存"}
          </Button>
          {deleteButton}
        </div>
      )}
    </PageContainer>
  );
}
