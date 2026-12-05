import { getCookie } from "hono/cookie";
import { createMiddleware } from "hono/factory";
import type { User } from "@noname/db";
import { SESSION_COOKIE_NAME, sessionTokenSchema } from "@noname/shared/session";
import { findUserBySession } from "./services/authService";

// ログイン中のユーザーを、ルートの中で c.get("user") で取り出せるようにする
export type AuthEnv = {
  Variables: {
    user: User;
  };
};

// ログインが必要なルートに付ける。ログインしていなければ 401 を返す
export const requireLogin = createMiddleware<AuthEnv>(async (c, next) => {
  // 形がおかしいトークンは、DB に問い合わせずに「ログインしていない」扱いにする
  const token = sessionTokenSchema.safeParse(getCookie(c, SESSION_COOKIE_NAME));
  const user = token.success ? await findUserBySession(token.data) : null;
  if (!user) {
    return c.json({ error: "ログインしてください" }, 401);
  }
  c.set("user", user);
  await next();
});
