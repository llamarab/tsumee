"use client";

import { useActionState } from "react";
import Link from "next/link";
import { loginUser, type LoginState } from "./actions";

const initialState: LoginState = { message: "" };

export default function LoginForm() {
  const [state, formAction, pending] = useActionState(loginUser, initialState);

  return (
    <main className="max-w-[400px] mx-auto my-10">
      <h1>招待制グループブログへようこそ</h1>
      <p>グループ内だけで共有できる、招待制のブログです。</p>
      <h2>ログイン</h2>
      <form action={formAction}>
        <div>
          <label htmlFor="email">メールアドレス</label>
          <input type="email" id="email" name="email" required />
        </div>
        <div>
          <label htmlFor="password">パスワード</label>
          <input type="password" id="password" name="password" required />
        </div>
        {state?.message && <p aria-live="polite">{state.message}</p>}
        <button type="submit" disabled={pending}>
          {pending ? "ログイン中..." : "ログイン"}
        </button>
      </form>
      <p>
        アカウントをお持ちでない方は <Link href="/signup">新規登録</Link>
      </p>
    </main>
  );
}
