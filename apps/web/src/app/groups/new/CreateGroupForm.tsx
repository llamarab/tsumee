"use client";

import { useActionState, useTransition, type BaseSyntheticEvent } from "react";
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
import { articleField, fieldText } from "@/lib/articleStyles";
import { createGroup, type CreateGroupState } from "../actions";

const initialState: CreateGroupState = { message: "" };

type FormInput = z.input<typeof createGroupSchema>;
type FormOutput = z.output<typeof createGroupSchema>;

// グループを新しく作るフォーム(グループ作成ページ /groups/new に置く)
export default function CreateGroupForm() {
  const [state, formAction] = useActionState(createGroup, initialState);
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
  });

  // チェックが通ったら、フォームの中身をそのままサーバーアクションに送る
  function onValid(_values: FormOutput, e?: BaseSyntheticEvent) {
    const form = e?.target;
    if (!(form instanceof HTMLFormElement)) return;
    startTransition(() => formAction(new FormData(form)));
  }

  return (
    <form onSubmit={handleSubmit(onValid)} noValidate className="grid gap-4">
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
      <Button type="submit" disabled={pending}>
        {pending ? "作成中..." : "作成する"}
      </Button>
    </form>
  );
}
