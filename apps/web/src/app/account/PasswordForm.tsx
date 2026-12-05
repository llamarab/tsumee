"use client";

import { useActionState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type * as z from "zod";
import { changePasswordFormSchema } from "@noname/shared/validation";
import { LIMITS } from "@noname/shared/limits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import FieldError from "@/components/FieldError";
import { changePassword, type AccountFormState } from "./actions";
import { useSuccessToast } from "./useSuccessToast";

type FormInput = z.input<typeof changePasswordFormSchema>;
type FormOutput = z.output<typeof changePasswordFormSchema>;

const initialState: AccountFormState = { ok: false, message: "" };

// パスワードの変更。変えたら、ほかの端末のログインは切れる(この端末はそのまま)
export default function PasswordForm() {
  const [state, formAction] = useActionState(changePassword, initialState);
  const [pending, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    clearErrors,
    reset,
    formState: { errors },
  } = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(changePasswordFormSchema),
    mode: "onSubmit",
    reValidateMode: "onSubmit",
    defaultValues: { currentPassword: "", newPassword: "", newPasswordConfirm: "" },
  });
  // 変えられたら、入力欄を空に戻す
  useSuccessToast(state, () => reset());

  // 確認用のパスワードはサーバーに送らない
  function onValid(values: FormOutput) {
    const formData = new FormData();
    formData.set("currentPassword", values.currentPassword);
    formData.set("newPassword", values.newPassword);
    startTransition(() => formAction(formData));
  }

  return (
    <section>
      <p className="mb-3 text-sm text-muted-foreground">
        変更すると、ほかの端末ではログアウトされます。
      </p>
      <form onSubmit={handleSubmit(onValid)} noValidate className="grid gap-3">
        <div className="grid gap-1.5">
          <Label htmlFor="currentPassword">今のパスワード</Label>
          <Input
            type="password"
            id="currentPassword"
            maxLength={LIMITS.passwordMax}
            autoComplete="current-password"
            aria-invalid={!!errors.currentPassword}
            aria-describedby="currentPassword-error"
            {...register("currentPassword", { onChange: () => clearErrors("currentPassword") })}
          />
          <FieldError id="currentPassword-error" message={errors.currentPassword?.message} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="newPassword">新しいパスワード</Label>
          <Input
            type="password"
            id="newPassword"
            maxLength={LIMITS.passwordMax}
            autoComplete="new-password"
            aria-invalid={!!errors.newPassword}
            aria-describedby="newPassword-error"
            {...register("newPassword", {
              onChange: () => clearErrors(["newPassword", "newPasswordConfirm"]),
            })}
          />
          <FieldError id="newPassword-error" message={errors.newPassword?.message} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="newPasswordConfirm">新しいパスワード(確認用)</Label>
          <Input
            type="password"
            id="newPasswordConfirm"
            maxLength={LIMITS.passwordMax}
            autoComplete="new-password"
            aria-invalid={!!errors.newPasswordConfirm}
            aria-describedby="newPasswordConfirm-error"
            {...register("newPasswordConfirm", {
              onChange: () => clearErrors("newPasswordConfirm"),
            })}
          />
          <FieldError id="newPasswordConfirm-error" message={errors.newPasswordConfirm?.message} />
        </div>
        {!state.ok && state.message && (
          <p className="text-sm text-destructive" aria-live="polite">
            {state.message}
          </p>
        )}
        <div className="flex justify-end">
          <Button type="submit" disabled={pending}>
            {pending ? "変更中..." : "パスワードを変更"}
          </Button>
        </div>
      </form>
    </section>
  );
}
