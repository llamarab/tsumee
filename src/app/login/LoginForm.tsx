"use client";

import { useActionState } from "react";
import { loginUser, type LoginState } from "./actions";

const initialState: LoginState = { message: "" };

export default function LoginForm() {
  const [state, formAction, pending] = useActionState(loginUser, initialState);

  return (
    <main style={{ maxWidth: 400, margin: "40px auto" }}>
      <h1>ログイン</h1>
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
    </main>
  );
}