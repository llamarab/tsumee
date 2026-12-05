"use client";

import { useActionState, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type * as z from "zod";
import { changeEmailSchema, emailChangeCodeSchema } from "@noname/shared/validation";
import { LIMITS } from "@noname/shared/limits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import FieldError from "@/components/FieldError";
import {
  cancelEmailChange,
  requestEmailChange,
  resendEmailChangeCode,
  verifyEmailChange,
  type AccountFormState,
} from "./actions";
import { useSuccessToast } from "./useSuccessToast";
import { emphasisText } from "@/lib/textStyles";
import { cn } from "@/lib/utils";

const initialState: AccountFormState = { ok: false, message: "" };

// メールアドレスの変更。新しいアドレスと今のパスワードを入れると、新しいアドレスに認証コードが届く。
// コードを入れたら変わる(登録のときと同じ仕組み)
export default function EmailForm({
  email,
  pendingEmail,
}: {
  email: string;
  /** 変更の途中なら、新しいアドレス(コードの入力欄を出す) */
  pendingEmail: string | null;
}) {
  // 送る・確かめるが成功すると、このページが表示し直されて入力欄が入れ替わる(下の2つの部品が消える)。
  // 結果のトーストを出せるよう、アクションの状態はここ(入れ替わらない側)で持つ
  const [requestState, requestAction] = useActionState(requestEmailChange, initialState);
  const [verifyState, verifyAction] = useActionState(verifyEmailChange, initialState);
  useSuccessToast(requestState);
  useSuccessToast(verifyState);

  return (
    <section>
      <p className="mb-3 text-sm text-muted-foreground">
        今のメールアドレス:<span className="break-all">{email}</span>
      </p>
      {pendingEmail ? (
        <CodeStep newEmail={pendingEmail} state={verifyState} verifyAction={verifyAction} />
      ) : (
        <RequestStep state={requestState} formAction={requestAction} />
      )}
    </section>
  );
}

type RequestInput = z.input<typeof changeEmailSchema>;
type RequestOutput = z.output<typeof changeEmailSchema>;

// 1. 新しいアドレスと今のパスワードを入れて、認証コードを送る
function RequestStep({
  state,
  formAction,
}: {
  state: AccountFormState;
  formAction: (formData: FormData) => void;
}) {
  const [pending, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    clearErrors,
    formState: { errors },
  } = useForm<RequestInput, unknown, RequestOutput>({
    resolver: zodResolver(changeEmailSchema),
    mode: "onSubmit",
    reValidateMode: "onSubmit",
  });

  function onValid(values: RequestOutput) {
    const formData = new FormData();
    formData.set("email", values.email);
    formData.set("password", values.password);
    startTransition(() => formAction(formData));
  }

  return (
    <form onSubmit={handleSubmit(onValid)} noValidate className="grid gap-3">
      <div className="grid gap-1.5">
        <Label htmlFor="newEmail">新しいメールアドレス</Label>
        <Input
          type="email"
          id="newEmail"
          maxLength={LIMITS.email}
          autoComplete="email"
          aria-invalid={!!errors.email}
          aria-describedby="newEmail-error"
          {...register("email", { onChange: () => clearErrors("email") })}
        />
        <FieldError id="newEmail-error" message={errors.email?.message} />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="emailPassword">今のパスワード</Label>
        <Input
          type="password"
          id="emailPassword"
          maxLength={LIMITS.passwordMax}
          autoComplete="current-password"
          aria-invalid={!!errors.password}
          aria-describedby="emailPassword-error"
          {...register("password", { onChange: () => clearErrors("password") })}
        />
        <FieldError id="emailPassword-error" message={errors.password?.message} />
      </div>
      {!state.ok && state.message && (
        <p className="text-sm text-destructive" aria-live="polite">
          {state.message}
        </p>
      )}
      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? "送信中..." : "認証コードを送る"}
        </Button>
      </div>
    </form>
  );
}

type CodeInput = z.input<typeof emailChangeCodeSchema>;
type CodeOutput = z.output<typeof emailChangeCodeSchema>;

// 2. 新しいアドレスに届いた認証コードを入れる
function CodeStep({
  newEmail,
  state,
  verifyAction,
}: {
  newEmail: string;
  state: AccountFormState;
  verifyAction: (formData: FormData) => void;
}) {
  const [resendState, resendAction, resending] = useActionState(
    resendEmailChangeCode,
    initialState,
  );
  const [pending, startTransition] = useTransition();
  const [, startOtherTransition] = useTransition();
  // サーバーのエラーは、入力し直したり再送したりしたら消す
  const [showServerError, setShowServerError] = useState(true);
  useSuccessToast(resendState);

  const {
    register,
    handleSubmit,
    clearErrors,
    formState: { errors },
  } = useForm<CodeInput, unknown, CodeOutput>({
    resolver: zodResolver(emailChangeCodeSchema),
    mode: "onSubmit",
    reValidateMode: "onSubmit",
  });

  function onValid(values: CodeOutput) {
    const formData = new FormData();
    formData.set("code", values.code);
    setShowServerError(true);
    startTransition(() => verifyAction(formData));
  }

  function resend() {
    clearErrors("code");
    setShowServerError(false);
    startOtherTransition(() => resendAction());
  }

  const codeError =
    errors.code?.message ??
    (showServerError && !state.ok && state.message ? state.message : undefined);

  return (
    <div className="grid gap-3">
      <p className="text-sm">
        <span className={cn("break-all", emphasisText)}>{newEmail}</span>{" "}
        に6桁の認証コードを送りました。コードを入力すると、メールアドレスが変わります(有効期限は10分です)。
      </p>
      <form onSubmit={handleSubmit(onValid)} noValidate className="grid gap-3">
        <div className="grid gap-1.5">
          <Label htmlFor="emailCode">認証コード</Label>
          <Input
            type="text"
            id="emailCode"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            aria-invalid={!!codeError}
            aria-describedby="emailCode-error"
            {...register("code", {
              onChange: () => {
                clearErrors("code");
                setShowServerError(false);
              },
            })}
          />
          <FieldError id="emailCode-error" message={codeError} />
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={() => startOtherTransition(() => cancelEmailChange())}
          >
            変更をやめる
          </Button>
          <Button type="button" variant="outline" onClick={resend} disabled={resending}>
            {resending ? "送信中..." : "認証コードを再送"}
          </Button>
          <Button type="submit" disabled={pending}>
            {pending ? "確認中..." : "メールアドレスを変更"}
          </Button>
        </div>
      </form>
      {!resendState.ok && resendState.message && (
        <p className="text-sm text-destructive" aria-live="polite">
          {resendState.message}
        </p>
      )}
    </div>
  );
}
