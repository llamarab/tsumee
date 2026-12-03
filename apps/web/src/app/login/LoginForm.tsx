"use client";

import { useActionState, useTransition } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type * as z from "zod";
import { loginSchema } from "@noname/shared/validation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import FieldError from "@/components/FieldError";
import PageContainer from "@/components/PageContainer";
import { withNext } from "@/lib/nextPath";
import { loginUser, type LoginState } from "./actions";

const initialState: LoginState = { message: "" };

type FormInput = z.input<typeof loginSchema>;
type FormOutput = z.output<typeof loginSchema>;

export default function LoginForm({ next }: { next: string | null }) {
  // サーバーアクション(ログイン)の結果。「メールアドレスかパスワードが違います」などが入る
  const [state, formAction] = useActionState(loginUser, initialState);
  const [pending, startTransition] = useTransition();

  // ログインでは、空でないかだけをブラウザで確かめる(形式や長さのルールは見せない。loginSchema)
  const {
    register,
    handleSubmit,
    clearErrors,
    formState: { errors },
  } = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(loginSchema),
    // チェックしてエラーを出すのは、ボタンを押したときだけ(入力中や欄を離れたときはチェックしない)。
    // 出たエラーは、その欄に入力したら消す(下の register の onChange)
    mode: "onSubmit",
    reValidateMode: "onSubmit",
  });

  // チェックが全部通ったときだけ呼ばれる
  function onValid(values: FormOutput) {
    const formData = new FormData();
    formData.set("email", values.email);
    formData.set("password", values.password);
    if (next) formData.set("next", next);
    startTransition(() => formAction(formData));
  }

  return (
    <PageContainer size="narrow">
      <h1>招待制グループブログへようこそ</h1>
      <p>グループ内だけで共有できる、招待制のブログです。</p>
      <h2>ログイン</h2>
      {/* ブラウザ標準のチェック(吹き出し)は使わず、入力欄の下に自分の文を出す(noValidate) */}
      <form onSubmit={handleSubmit(onValid)} noValidate className="grid gap-4">
        <div className="grid gap-1.5">
          <Label htmlFor="email">メールアドレス</Label>
          <Input
            type="email"
            id="email"
            autoComplete="email"
            aria-invalid={!!errors.email}
            aria-describedby="email-error"
            {...register("email", { onChange: () => clearErrors("email") })}
          />
          <FieldError id="email-error" message={errors.email?.message} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="password">パスワード</Label>
          <Input
            type="password"
            id="password"
            autoComplete="current-password"
            aria-invalid={!!errors.password}
            aria-describedby="password-error"
            {...register("password", { onChange: () => clearErrors("password") })}
          />
          <FieldError id="password-error" message={errors.password?.message} />
        </div>
        {state?.message && (
          <p className="text-sm text-destructive" aria-live="polite">
            {state.message}
          </p>
        )}
        <Button type="submit" disabled={pending}>
          {pending ? "ログイン中..." : "ログイン"}
        </Button>
      </form>
      <p>
        アカウントをお持ちでない方は <Link href={withNext("/signup", next)}>新規登録</Link>
      </p>
    </PageContainer>
  );
}
