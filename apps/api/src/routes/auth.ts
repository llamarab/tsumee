import { Hono } from "hono";
import type { RequestIdVariables } from "hono/request-id";
import { getCookie } from "hono/cookie";
import { firstError, loginSchema, signupSchema } from "@noname/shared/validation";
import { SESSION_COOKIE_NAME, sessionTokenSchema } from "@noname/shared/session";
import { readJson } from "../http";
import { logger } from "../logger";
import { login, logout, signup } from "../services/authService";

// 登録・ログイン・ログアウトの API(Controller)。
// 処理の中身は services/authService.ts。ログはリクエスト ID と一緒に、ここで出す
export const auth = new Hono<{ Variables: RequestIdVariables }>();

// アカウント登録
auth.post("/signup", async (c) => {
  const parsed = signupSchema.safeParse(await readJson(c));
  if (!parsed.success) {
    return c.json({ error: firstError(parsed.error) }, 400);
  }

  const result = await signup(parsed.data);
  if (!result.ok) {
    return c.json({ error: "このメールアドレスは既に登録されています" }, 409);
  }

  logger.info("signup", { userId: String(result.userId), requestId: c.get("requestId") });
  return c.body(null, 201);
});

// ログイン。成功したらセッションを作り、トークンを返す。
// ブラウザに Cookie を保存するのは web の役目(ブラウザが話す相手は web だけなので)
auth.post("/login", async (c) => {
  const parsed = loginSchema.safeParse(await readJson(c));
  if (!parsed.success) {
    return c.json({ error: firstError(parsed.error) }, 400);
  }

  const result = await login(parsed.data);
  if (!result.ok) {
    // 何度も失敗していないかを後で調べられるように残す(メールアドレスは出さない)
    logger.warn("login failed", { requestId: c.get("requestId") });
    return c.json({ error: "メールアドレスまたはパスワードが間違っています" }, 401);
  }

  logger.info("login", { userId: String(result.userId), requestId: c.get("requestId") });
  return c.json({ token: result.token, expiresAt: result.expiresAt.toISOString() });
});

// ログアウト。Cookie のセッションを DB から消す(ログインしていなくてもエラーにしない)
auth.post("/logout", async (c) => {
  const parsed = sessionTokenSchema.safeParse(getCookie(c, SESSION_COOKIE_NAME));
  if (parsed.success) {
    const userId = await logout(parsed.data);
    if (userId !== null) {
      logger.info("logout", { userId: String(userId), requestId: c.get("requestId") });
    }
  }
  return c.body(null, 204);
});
