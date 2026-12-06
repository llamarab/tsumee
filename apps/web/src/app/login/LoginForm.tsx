"use client";

import { useActionState, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type * as z from "zod";
import { HugeiconsIcon } from "@hugeicons/react";
import { Mail01Icon } from "@hugeicons/core-free-icons";
import { loginEmailSchema } from "@noname/shared/validation";
import { LIMITS } from "@noname/shared/limits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import FieldError from "@/components/FieldError";
import PageContainer from "@/components/PageContainer";
import { withNext } from "@/lib/nextPath";
import { emphasisText } from "@/lib/textStyles";
import { cn } from "@/lib/utils";
import { sendLoginCode, type LoginState } from "./actions";

const initialState: LoginState = { message: "" };

type FormInput = z.input<typeof loginEmailSchema>;
type FormOutput = z.output<typeof loginEmailSchema>;

/**
 * ログインの入口。「メールアドレスでログイン」と「Google でログイン」の2つから選ぶ。
 * 登録とログインは分けない(初めての人は、メールアドレスの確認のあとにユーザー名を決める)。
 * 「メールアドレスでログイン」を押すと、その下にメールアドレスの欄と「認証コードを送る」ボタンが出る
 */
export default function LoginForm({ next }: { next: string | null }) {
  const [showEmailForm, setShowEmailForm] = useState(false);
  // サーバーアクションの結果。メールを送れなかったなど、サーバーでしか分からないエラーが入る
  const [state, formAction] = useActionState(sendLoginCode, initialState);
  const [pending, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    clearErrors,
    formState: { errors },
  } = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(loginEmailSchema),
    // チェックしてエラーを出すのは、ボタンを押したときだけ。出たエラーは、入力したら消す
    mode: "onSubmit",
    reValidateMode: "onSubmit",
  });

  function onValid(values: FormOutput) {
    const formData = new FormData();
    formData.set("email", values.email);
    if (next) formData.set("next", next);
    startTransition(() => formAction(formData));
  }

  return (
    <PageContainer size="narrow">
      <h1 className={cn("text-center text-lg/snug", emphasisText)}>ログイン</h1>
      <p className="mt-1 text-center text-xs text-muted-foreground">
        初めての方も、ここから始められます
      </p>

      <div className="mt-8 grid gap-3">
        {/* Google のログイン画面へ移る(戻ってきたら /auth/google/callback がログインを済ませる) */}
        <Button asChild variant="outline" size="lg">
          <a href={withNext("/auth/google", next)}>
            <GoogleIcon />
            Google でログイン
          </a>
        </Button>

        <Button
          type="button"
          variant={showEmailForm ? "secondary" : "outline"}
          size="lg"
          aria-expanded={showEmailForm}
          aria-controls="email-login"
          onClick={() => setShowEmailForm((v) => !v)}
        >
          <HugeiconsIcon icon={Mail01Icon} />
          メールアドレスでログイン
        </Button>

        {showEmailForm && (
          // ブラウザ標準のチェック(吹き出し)は使わず、入力欄の下に自分の文を出す(noValidate)
          <form
            id="email-login"
            onSubmit={handleSubmit(onValid)}
            noValidate
            className="mt-2 grid animate-rise-in gap-3 motion-reduce:animate-none"
          >
            <div className="grid gap-1.5">
              <Label htmlFor="email">メールアドレス</Label>
              <Input
                type="email"
                id="email"
                autoComplete="email"
                autoFocus
                maxLength={LIMITS.email}
                aria-invalid={!!errors.email}
                aria-describedby="email-error"
                {...register("email", { onChange: () => clearErrors("email") })}
              />
              <FieldError id="email-error" message={errors.email?.message} />
            </div>
            {state.message && (
              <p className="text-sm text-destructive" aria-live="polite">
                {state.message}
              </p>
            )}
            <Button type="submit" disabled={pending}>
              {pending ? "送信中..." : "認証コードを送る"}
            </Button>
          </form>
        )}
      </div>
    </PageContainer>
  );
}

// Google のロゴ(Google のブランドの決まりに沿った4色の「G」)
function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className="size-4">
      <path
        fill="#FFC107"
        d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"
      />
      <path
        fill="#FF3D00"
        d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"
      />
    </svg>
  );
}
