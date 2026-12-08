"use client";

import { pageTitleText } from "@/lib/textStyles";
import { useActionState, useTransition, type BaseSyntheticEvent, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type * as z from "zod";
import { createGroupSchema } from "@noname/shared/validation";
import { LIMITS } from "@noname/shared/limits";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import FieldError from "@/components/FieldError";
import PageContainer from "@/components/PageContainer";
import { articleField, fieldText } from "@/lib/articleStyles";
import { AvatarPicker } from "@/components/AvatarPicker";
import GroupAvatar from "@/components/GroupAvatar";
import { updateGroup, updateGroupAvatar, type UpdateGroupState } from "./actions";

const initialState: UpdateGroupState = { message: "" };

// 入力欄はグループ名と説明だけなので、作成と同じルールでチェックする(groupId は hidden で送る)
type FormInput = z.input<typeof createGroupSchema>;
type FormOutput = z.output<typeof createGroupSchema>;

export default function EditGroupForm({
  groupId,
  name,
  description,
  avatar,
  deleteButton,
}: {
  groupId: number;
  name: string;
  description: string;
  /** アイコンの写真の版(写真がなければ null) */
  avatar: string | null;
  /** グループの削除ボタン(作成者のときだけ渡される)。保存ボタンの横に並べる */
  deleteButton?: ReactNode;
}) {
  const [state, formAction] = useActionState(updateGroup, initialState);
  const [pending, startTransition] = useTransition();

  // 入力チェックはブラウザで先に行う(React Hook Form + zod。ルールと文はサーバーと同じ)
  const {
    register,
    handleSubmit,
    clearErrors,
    formState: { errors },
  } = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(createGroupSchema),
    // チェックしてエラーを出すのは、ボタンを押したときだけ(入力中や欄を離れたときはチェックしない)。
    // 出たエラーは、その欄に入力したら消す(下の register の onChange)
    mode: "onSubmit",
    reValidateMode: "onSubmit",
    defaultValues: { name, description },
  });

  // チェックが通ったら、フォームの中身(hidden の groupId も)をそのままサーバーアクションに送る
  function onValid(_values: FormOutput, e?: BaseSyntheticEvent) {
    const form = e?.target;
    if (!(form instanceof HTMLFormElement)) return;
    startTransition(() => formAction(new FormData(form)));
  }

  return (
    <PageContainer size="narrow">
      <h1 className={`${pageTitleText} mb-4`}>グループを編集</h1>
      {/* グループのアイコン。押すと写真を選べる(保存ボタンとは別に、選んだらすぐ変わる) */}
      <div className="mb-4 flex justify-center">
        <AvatarPicker
          label="グループのアイコンの写真を選ぶ"
          upload={(formData) => updateGroupAvatar(groupId, formData)}
        >
          <GroupAvatar
            className="size-16"
            groupId={groupId}
            name={name}
            avatar={avatar}
            fallbackClassName="text-2xl"
          />
        </AvatarPicker>
      </div>
      <form id="edit-group-form" onSubmit={handleSubmit(onValid)} noValidate className="grid gap-4">
        <input type="hidden" name="groupId" value={groupId} />
        {/*
          記事の入力欄と同じ見た目(薄い背景・枠なし)にしている。
          見出しは画面には出さず(読み上げ用に残す)、入力欄の中の薄い文字で示す
        */}
        <div className="grid gap-1.5">
          <Label htmlFor="name" className="sr-only">
            グループ名
          </Label>
          <Input
            type="text"
            id="name"
            maxLength={LIMITS.groupName}
            placeholder="グループ名"
            className={cn(articleField, fieldText)}
            aria-invalid={!!errors.name}
            aria-describedby="name-error"
            {...register("name", { onChange: () => clearErrors("name") })}
          />
          <FieldError id="name-error" message={errors.name?.message} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="description" className="sr-only">
            説明(任意)
          </Label>
          <Textarea
            id="description"
            maxLength={LIMITS.groupDescription}
            placeholder="説明(任意)"
            className={cn(articleField, fieldText, "min-h-24")}
            aria-invalid={!!errors.description}
            aria-describedby="description-error"
            {...register("description", { onChange: () => clearErrors("description") })}
          />
          <FieldError id="description-error" message={errors.description?.message} />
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
