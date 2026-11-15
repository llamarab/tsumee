"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { loginUser, type LoginState } from "./actions";
import PageContainer from "@/components/PageContainer";
import { withNext } from "@/lib/nextPath";

const initialState: LoginState = { message: "" };

export default function LoginForm({ next }: { next: string | null }) {
  const [state, formAction, pending] = useActionState(loginUser, initialState);

  return (
    <PageContainer size="narrow">
      <h1>招待制グループブログへようこそ</h1>
      <p>グループ内だけで共有できる、招待制のブログです。</p>
      <h2>ログイン</h2>
      <form action={formAction} className="grid gap-4">
        {next && <input type="hidden" name="next" value={next} />}
        <div className="grid gap-1.5">
          <Label htmlFor="email">メールアドレス</Label>
          <Input type="email" id="email" name="email" required />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="password">パスワード</Label>
          <Input type="password" id="password" name="password" required />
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
