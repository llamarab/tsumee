"use client";

import { useActionState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type * as z from "zod";
import { usernameFormSchema } from "@noname/shared/validation";
import { LIMITS } from "@noname/shared/limits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import FieldError from "@/components/FieldError";
import PageContainer from "@/components/PageContainer";
import { emphasisText } from "@/lib/textStyles";
import { cn } from "@/lib/utils";
import { chooseUsername, type UsernameState } from "./actions";

const initialState: UsernameState = { message: "" };

type FormInput = z.input<typeof usernameFormSchema>;
type FormOutput = z.output<typeof usernameFormSchema>;

export default function UsernameForm({
  token,
  email,
  suggestedName,
  next,
}: {
  token: string;
  email: string;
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
      <h1>ユーザー名の登録</h1>
      <p className="mb-4 text-sm">
        <span className={cn("break-all", emphasisText)}>{email}</span>{" "}
        で初めてログインします。グループのメンバーに表示される名前を決めてください(あとから変えられます)。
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
