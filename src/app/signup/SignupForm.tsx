"use client";

import { useActionState } from "react";
import { registerUser, type SignupState } from "./actions";

const initialState: SignupState = { message: "" };

export default function SignupForm() {
  const [state, formAction, pending] = useActionState(registerUser, initialState);

  return (
    <main style={{ maxWidth: 400, margin: "40px auto" }}>
      <h1>ユーザー登録</h1>
      <form action={formAction}>
        <div>
          <label htmlFor="username">ユーザー名</label>
          <input type="text" id="username" name="username" required />
        </div>
        <div>
          <label htmlFor="email">メールアドレス</label>
          <input type="email" id="email" name="email" required />
        </div>
        <div>
          <label htmlFor="password">パスワード</label>
          <input type="password" id="password" name="password" required minLength={8} />
        </div>
        {state?.message && <p aria-live="polite">{state.message}</p>}
        <button type="submit" disabled={pending}>
          {pending ? "登録中..." : "登録する"}
        </button>
      </form>
    </main>
  );
}