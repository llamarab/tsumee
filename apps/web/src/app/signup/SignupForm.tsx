"use client";

import { useActionState, useTransition } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type * as z from "zod";
import { signupFormSchema } from "@noname/shared/validation";
import { LIMITS } from "@noname/shared/limits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import FieldError from "@/components/FieldError";
import PageContainer from "@/components/PageContainer";
import { withNext } from "@/lib/nextPath";
import { registerUser, type SignupState } from "./actions";

const initialState: SignupState = { message: "" };

type FormInput = z.input<typeof signupFormSchema>;
type FormOutput = z.output<typeof signupFormSchema>;

export default function SignupForm({ next }: { next: string | null }) {
  // サーバーアクション(登録)の結果。メールアドレスの重複など、サーバーでしか分からないエラーが入る
  const [state, formAction] = useActionState(registerUser, initialState);
  const [pending, startTransition] = useTransition();

  // 入力チェックはブラウザで先に行う(React Hook Form + zod)。ルールと文はサーバーと同じスキーマを使う。
  const {
    register,
    handleSubmit,
    clearErrors,
    formState: { errors },
  } = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(signupFormSchema),
    // チェックしてエラーを出すのは、ボタンを押したときだけ(入力中や欄を離れたときはチェックしない)。
    // 出たエラーは、その欄に入力したら消す(下の register の onChange)
    mode: "onSubmit",
    reValidateMode: "onSubmit",
  });

  // チェックが全部通ったときだけ呼ばれる。確認用のパスワードはサーバーに送らない
  function onValid(values: FormOutput) {
    const formData = new FormData();
    formData.set("username", values.username);
    formData.set("email", values.email);
    formData.set("password", values.password);
    if (next) formData.set("next", next);
    startTransition(() => formAction(formData));
  }

  return (
    <PageContainer size="narrow">
      <h1>ユーザー登録</h1>
      {/* ブラウザ標準のチェック(吹き出し)は使わず、入力欄の下に自分の文を出す(noValidate) */}
      <form onSubmit={handleSubmit(onValid)} noValidate className="grid gap-4">
        <div className="grid gap-1.5">
          <Label htmlFor="username">ユーザー名</Label>
          <Input
            type="text"
            id="username"
            maxLength={LIMITS.username}
            aria-invalid={!!errors.username}
            aria-describedby="username-error"
            {...register("username", { onChange: () => clearErrors("username") })}
          />
          <FieldError id="username-error" message={errors.username?.message} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="email">メールアドレス</Label>
          <Input
            type="email"
            id="email"
            maxLength={LIMITS.email}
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
            maxLength={LIMITS.passwordMax}
            autoComplete="new-password"
            aria-invalid={!!errors.password}
            aria-describedby="password-error"
            {...register("password", {
              // パスワードを直すと一致することもあるので、確認用の「一致しません」も消す
              onChange: () => clearErrors(["password", "passwordConfirm"]),
            })}
          />
          <FieldError id="password-error" message={errors.password?.message} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="passwordConfirm">パスワード(確認用)</Label>
          <Input
            type="password"
            id="passwordConfirm"
            maxLength={LIMITS.passwordMax}
            autoComplete="new-password"
            aria-invalid={!!errors.passwordConfirm}
            aria-describedby="passwordConfirm-error"
            {...register("passwordConfirm", { onChange: () => clearErrors("passwordConfirm") })}
          />
          <FieldError id="passwordConfirm-error" message={errors.passwordConfirm?.message} />
        </div>
        {state?.message && (
          <p className="text-sm text-destructive" aria-live="polite">
            {state.message}
          </p>
        )}
        <Button type="submit" disabled={pending}>
          {pending ? "登録中..." : "登録する"}
        </Button>
      </form>
      <p>
        アカウントをお持ちの方は <Link href={withNext("/login", next)}>ログイン</Link>
      </p>
    </PageContainer>
  );
}
