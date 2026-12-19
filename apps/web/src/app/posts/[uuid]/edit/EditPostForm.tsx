"use client";

import { useActionState, useTransition, type BaseSyntheticEvent } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type * as z from "zod";
import { postFieldsSchema } from "@noname/shared/validation";
import { LIMITS } from "@noname/shared/limits";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import FieldError from "@/components/FieldError";
import PageContainer from "@/components/PageContainer";
import { pageTitleText } from "@/lib/textStyles";
import {
  articleBodyText,
  articleBodyField,
  articleCard,
  articleTitleField,
  articleTitleText,
} from "@/lib/articleStyles";
import { updatePost, type UpdatePostState } from "./actions";

const initialState: UpdatePostState = { message: "" };

type FormInput = z.input<typeof postFieldsSchema>;
type FormOutput = z.output<typeof postFieldsSchema>;

export default function EditPostForm({
  uuid,
  title,
  body,
}: {
  uuid: string;
  title: string;
  body: string;
}) {
  const [state, formAction] = useActionState(updatePost, initialState);
  const [pending, startTransition] = useTransition();

  // 入力チェックはブラウザで先に行う(React Hook Form + zod。ルールと文はサーバーと同じ)。
  // React Hook Form で送るとフォームが空に戻らないので、サーバーでエラーになっても書き直した内容が残る
  const {
    register,
    handleSubmit,
    clearErrors,
    formState: { errors },
  } = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(postFieldsSchema),
    // チェックしてエラーを出すのは、ボタンを押したときだけ(入力中や欄を離れたときはチェックしない)。
    // 出たエラーは、その欄に入力したら消す(下の register の onChange)
    mode: "onSubmit",
    reValidateMode: "onSubmit",
    defaultValues: { title, body },
  });

  // チェックが通ったら、フォームの中身(hidden の uuid も)をそのままサーバーアクションに送る
  function onValid(_values: FormOutput, e?: BaseSyntheticEvent) {
    const form = e?.target;
    if (!(form instanceof HTMLFormElement)) return;
    startTransition(() => formAction(new FormData(form)));
  }

  return (
    <PageContainer size="wide">
      <h1 className={`${pageTitleText} mb-4`}>投稿の編集</h1>
      {/*
        /home の投稿フォームと同じく、タイトルと本文は投稿ページと同じ文字の見た目(articleStyles)にしている。
        見出しは画面には出さず(読み上げ用に残す)、入力欄の中の薄い文字で示す
      */}
      {/* /home と同じく、入力欄と更新ボタンを1枚の白いカードにまとめる */}
      <form onSubmit={handleSubmit(onValid)} noValidate className={cn(articleCard, "grid gap-4")}>
        <input type="hidden" name="uuid" value={uuid} />
        <div className="grid gap-1.5">
          <Label htmlFor="title" className="sr-only">
            タイトル
          </Label>
          <Input
            type="text"
            id="title"
            maxLength={LIMITS.postTitle}
            placeholder="タイトル"
            className={cn(articleTitleField, articleTitleText)}
            aria-invalid={!!errors.title}
            aria-describedby="title-error"
            {...register("title", { onChange: () => clearErrors("title") })}
          />
          <FieldError id="title-error" message={errors.title?.message} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="body" className="sr-only">
            本文
          </Label>
          {/* 書いた分だけ縦に伸びる。短い本文でも、ある程度の高さは取っておく */}
          <Textarea
            id="body"
            maxLength={LIMITS.postBody}
            placeholder="本文"
            className={cn(articleBodyField, articleBodyText, "min-h-72")}
            aria-invalid={!!errors.body}
            aria-describedby="body-error"
            {...register("body", { onChange: () => clearErrors("body") })}
          />
          <FieldError id="body-error" message={errors.body?.message} />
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
    </PageContainer>
  );
}
