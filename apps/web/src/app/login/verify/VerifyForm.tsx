"use client";

import { useActionState, useState, useTransition } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type * as z from "zod";
import { loginCodeFormSchema } from "@tsumee/shared/validation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import FieldError from "@/components/FieldError";
import PageContainer from "@/components/PageContainer";
import { withNext } from "@/lib/nextPath";
import { resendLoginCode, verifyLoginCode, type ResendState, type VerifyState } from "./actions";
import { emphasisText, pageTitleText } from "@/lib/textStyles";
import { cn } from "@/lib/utils";

type FormInput = z.input<typeof loginCodeFormSchema>;
type FormOutput = z.output<typeof loginCodeFormSchema>;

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
  const [state, verifyAction] = useActionState(verifyLoginCode, { message: "" } as VerifyState);
  const [resendState, resendAction, resending] = useActionState(resendLoginCode, {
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
    resolver: zodResolver(loginCodeFormSchema),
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
      <h1 className={pageTitleText}>認証コードの入力</h1>
      <p className="mt-2 mb-4 text-center text-sm">
        <span className={cn("break-all", emphasisText)}>{email}</span>{" "}
        に届いた6桁のコードを入力してください。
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
          {pending ? "確認中..." : "ログイン"}
        </Button>
      </form>

      {/* コードの再送と、メールアドレスの入れ直しを横に並べる */}
      <div className="mt-4 flex gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="flex-1"
          onClick={resend}
          disabled={resending}
        >
          {resending ? "送信中..." : "認証コードを再送"}
        </Button>
        <Button asChild variant="outline" size="sm" className="flex-1">
          <Link href={withNext("/login", next)}>メールアドレスを変更</Link>
        </Button>
      </div>
      {resendState.message && (
        <p
          className={cn(
            "mt-2 text-sm",
            resendState.ok ? "text-muted-foreground" : "text-destructive",
          )}
          aria-live="polite"
        >
          {resendState.message}
        </p>
      )}
    </PageContainer>
  );
}
