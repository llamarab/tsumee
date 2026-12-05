"use client";

import { useActionState, useState, useTransition } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type * as z from "zod";
import { signupCodeFormSchema } from "@noname/shared/validation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import FieldError from "@/components/FieldError";
import PageContainer from "@/components/PageContainer";
import { withNext } from "@/lib/nextPath";
import { resendSignupCode, verifySignupCode, type ResendState, type VerifyState } from "./actions";
import { emphasisText } from "@/lib/textStyles";
import { cn } from "@/lib/utils";

type FormInput = z.input<typeof signupCodeFormSchema>;
type FormOutput = z.output<typeof signupCodeFormSchema>;

export default function VerifyForm({
  token,
  email,
  next,
}: {
  token: string;
  email: string;
  next: string | null;
}) {
  // サーバーアクションの結果。コードが違う・期限切れなど、サーバーでしか分からないエラーが入る
  const [state, verifyAction] = useActionState(verifySignupCode, { message: "" } as VerifyState);
  const [resendState, resendAction, resending] = useActionState(resendSignupCode, {
    ok: false,
    message: "",
  } as ResendState);
  const [pending, startTransition] = useTransition();
  const [, startResendTransition] = useTransition();
  // サーバーのエラーは、入力し直したり再送したりしたら消す
  const [showServerError, setShowServerError] = useState(true);

  // 入力チェック(空・6桁の数字か)はブラウザで先に行う。ルールと文はサーバーと同じスキーマを使う
  const {
    register,
    handleSubmit,
    clearErrors,
    formState: { errors },
  } = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(signupCodeFormSchema),
    mode: "onSubmit",
    reValidateMode: "onSubmit",
  });

  function onValid(values: FormOutput) {
    const formData = new FormData();
    formData.set("token", token);
    formData.set("code", values.code);
    if (next) formData.set("next", next);
    setShowServerError(true);
    startTransition(() => verifyAction(formData));
  }

  function resend() {
    const formData = new FormData();
    formData.set("token", token);
    clearErrors("code");
    setShowServerError(false);
    startResendTransition(() => resendAction(formData));
  }

  // 入力欄の下に出すエラー。ブラウザのチェック(空など)を先に、なければサーバーの結果を出す
  const codeError = errors.code?.message ?? ((showServerError && state.message) || undefined);

  return (
    <PageContainer size="narrow">
      <h1>認証コードの入力</h1>
      <p className="mb-4 text-sm">
        <span className={cn("break-all", emphasisText)}>{email}</span>{" "}
        に6桁の認証コードを送りました。メールに書かれたコードを入力してください(有効期限は10分です)。
      </p>
      <form onSubmit={handleSubmit(onValid)} noValidate className="grid gap-4">
        <div className="grid gap-1.5">
          <Label htmlFor="code">認証コード</Label>
          <Input
            type="text"
            id="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            aria-invalid={!!codeError}
            aria-describedby="code-error"
            {...register("code", {
              onChange: () => {
                clearErrors("code");
                setShowServerError(false);
              },
            })}
          />
          <FieldError id="code-error" message={codeError} />
        </div>
        <Button type="submit" disabled={pending}>
          {pending ? "確認中..." : "登録する"}
        </Button>
      </form>

      <div className="mt-6 grid gap-1.5 text-sm">
        <p>メールが届かないときは、迷惑メールのフォルダも確認してください。</p>
        <div>
          <Button type="button" variant="outline" size="sm" onClick={resend} disabled={resending}>
            {resending ? "送信中..." : "認証コードを再送"}
          </Button>
        </div>
        {resendState.message && (
          <p
            className={resendState.ok ? "text-muted-foreground" : "text-destructive"}
            aria-live="polite"
          >
            {resendState.message}
          </p>
        )}
        <p className="mt-2">
          メールアドレスを間違えたときは <Link href={withNext("/signup", next)}>登録し直す</Link>
        </p>
      </div>
    </PageContainer>
  );
}
