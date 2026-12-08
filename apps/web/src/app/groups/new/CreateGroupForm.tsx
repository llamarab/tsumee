"use client";

import { useActionState, useState, useTransition, type BaseSyntheticEvent } from "react";
import { useForm, useWatch } from "react-hook-form";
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
import { AvatarPicker } from "@/components/AvatarPicker";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
  // 選んで切り取ったアイコンの写真と、それをアイコンに出すための URL(ブラウザの中だけ)。
  // グループを作るときに一緒に送る(null なら写真なし)
  const [avatar, setAvatar] = useState<{ image: Blob; url: string } | null>(null);
  function changeAvatar(image: Blob) {
    if (avatar) URL.revokeObjectURL(avatar.url);
    setAvatar({ image, url: URL.createObjectURL(image) });
  }

  const {
    register,
    handleSubmit,
    clearErrors,
    control,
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
    const formData = new FormData(form);
    if (avatar) formData.set("avatar", avatar.image);
    startTransition(() => formAction(formData));
  }

  // 写真を選ぶ前は、入力中のグループ名の1文字目をアイコンに出す
  const name = useWatch({ control, name: "name" });
  const initial = Array.from(name ?? "")[0] ?? "";

  return (
    <form onSubmit={handleSubmit(onValid)} noValidate className="grid gap-4">
      {/* グループのアイコン。押すと写真を選んで切り取れる(送るのは「作成する」を押したとき) */}
      <div className="flex flex-col items-center gap-2">
        <AvatarPicker label="グループのアイコンの写真を選ぶ" onPicked={changeAvatar}>
          <Avatar className="size-16">
            {avatar && <AvatarImage src={avatar.url} alt="選んだアイコンの写真" />}
            <AvatarFallback className="bg-avatar text-2xl text-foreground">
              {initial}
            </AvatarFallback>
          </Avatar>
        </AvatarPicker>
      </div>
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
