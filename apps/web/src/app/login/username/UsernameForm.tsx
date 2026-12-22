"use client";

import { useActionState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type * as z from "zod";
import { usernameFormSchema } from "@tsumee/shared/validation";
import { LIMITS } from "@tsumee/shared/limits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import FieldError from "@/components/FieldError";
import PageContainer from "@/components/PageContainer";
import { pageTitleText } from "@/lib/textStyles";
import { chooseUsername, type UsernameState } from "./actions";

const initialState: UsernameState = { message: "" };

type FormInput = z.input<typeof usernameFormSchema>;
type FormOutput = z.output<typeof usernameFormSchema>;

export default function UsernameForm({
  token,
  suggestedName,
  next,
}: {
  token: string;
  /** 欄に最初から入れておく名前(Google の名前。メールのときは null) */
  suggestedName: string | null;
  next: string | null;
}) {
  const [state, formAction] = useActionState(chooseUsername, initialState);
  const [pending, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    clearErrors,
    formState: { errors },
  } = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(usernameFormSchema),
    defaultValues: { username: suggestedName ?? "" },
    mode: "onSubmit",
    reValidateMode: "onSubmit",
  });

  function onValid(values: FormOutput) {
    const formData = new FormData();
    formData.set("token", token);
    formData.set("username", values.username);
    if (next) formData.set("next", next);
    startTransition(() => formAction(formData));
  }

  // 入力欄の下に出すエラー。ブラウザのチェック(空・長さ)を先に、なければサーバーの結果を出す
  const usernameError = errors.username?.message ?? (state.message || undefined);

  return (
    <PageContainer size="narrow">
      <h1 className={pageTitleText}>ユーザー名の登録</h1>
      <p className="mt-2 mb-4 text-center text-xs text-muted-foreground">
        メンバーに表示される名前です（あとから変更できます）。
      </p>
      <form onSubmit={handleSubmit(onValid)} noValidate className="grid gap-4">
        <div className="grid gap-1.5">
          <Label htmlFor="username">ユーザー名</Label>
          <Input
            type="text"
            id="username"
            autoFocus
            maxLength={LIMITS.username}
            aria-invalid={!!usernameError}
            aria-describedby="username-error"
            {...register("username", { onChange: () => clearErrors("username") })}
          />
          <FieldError id="username-error" message={usernameError} />
        </div>
        <Button type="submit" disabled={pending}>
          {pending ? "登録中..." : "はじめる"}
        </Button>
      </form>
    </PageContainer>
  );
}
