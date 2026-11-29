"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { registerUser, type SignupState } from "./actions";
import PageContainer from "@/components/PageContainer";
import { withNext } from "@/lib/nextPath";
import { LIMITS } from "@noname/shared/limits";

const initialState: SignupState = { message: "" };

export default function SignupForm({ next }: { next: string | null }) {
  const [state, formAction, pending] = useActionState(registerUser, initialState);

  return (
    <PageContainer size="narrow">
      <h1>ユーザー登録</h1>
      <form action={formAction} className="grid gap-4">
        {next && <input type="hidden" name="next" value={next} />}
        <div className="grid gap-1.5">
          <Label htmlFor="username">ユーザー名</Label>
          <Input
            type="text"
            id="username"
            name="username"
            required
            maxLength={LIMITS.username}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="email">メールアドレス</Label>
          <Input type="email" id="email" name="email" required maxLength={LIMITS.email} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="password">パスワード</Label>
          <Input
            type="password"
            id="password"
            name="password"
            required
            minLength={LIMITS.passwordMin}
            maxLength={LIMITS.passwordMax}
          />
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
