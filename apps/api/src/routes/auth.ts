import crypto from "node:crypto";
import { Hono } from "hono";
import type { RequestIdVariables } from "hono/request-id";
import { getCookie } from "hono/cookie";
import { prisma } from "@noname/db";
import { firstError, loginSchema, signupSchema } from "@noname/shared/validation";
import { SESSION_COOKIE_NAME, sessionTokenSchema } from "@noname/shared/session";
import { hashPassword, verifyPassword } from "../password";
import { readJson } from "../http";
import { logger } from "../logger";

// ログインの有効期間(30日)
const SESSION_DURATION_MS = 1000 * 60 * 60 * 24 * 30;

export const auth = new Hono<{ Variables: RequestIdVariables }>();

// アカウント登録
auth.post("/signup", async (c) => {
  const parsed = signupSchema.safeParse(await readJson(c));
  if (!parsed.success) {
    return c.json({ error: firstError(parsed.error) }, 400);
  }
  const { username, email, password } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return c.json({ error: "このメールアドレスは既に登録されています" }, 409);
  }

  const passwordHash = await hashPassword(password);
  const user = await prisma.user.create({ data: { username, email, passwordHash } });
  logger.info("signup", { userId: String(user.id), requestId: c.get("requestId") });

  return c.body(null, 201);
});

// ログイン。成功したらセッションを作り、トークンを返す。
// ブラウザに Cookie を保存するのは web の役目(ブラウザが話す相手は web だけなので)
auth.post("/login", async (c) => {
  const parsed = loginSchema.safeParse(await readJson(c));
  if (!parsed.success) {
    return c.json({ error: firstError(parsed.error) }, 400);
  }
  const { email, password } = parsed.data;

  const user = await prisma.user.findUnique({ where: { email } });

  // ユーザーが存在しない場合も、パスワードが違う場合も同じメッセージにする
  // (区別できてしまうと「このメールアドレスは登録済み」と外部から探れてしまうため)
  if (!user || !(await verifyPassword(user.passwordHash, password))) {
    // 何度も失敗していないかを後で調べられるように残す(メールアドレスは出さない)
    logger.warn("login failed", { requestId: c.get("requestId") });
    return c.json({ error: "メールアドレスまたはパスワードが間違っています" }, 401);
  }

  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);
  await prisma.session.create({ data: { id: token, userId: user.id, expiresAt } });
  logger.info("login", { userId: String(user.id), requestId: c.get("requestId") });

  return c.json({ token, expiresAt: expiresAt.toISOString() });
});

// ログアウト。Cookie のセッションを DB から消す(ログインしていなくてもエラーにしない)
auth.post("/logout", async (c) => {
  const parsed = sessionTokenSchema.safeParse(getCookie(c, SESSION_COOKIE_NAME));
  if (parsed.success) {
    // 消したセッションの持ち主を、ログのために取っておく
    const session = await prisma.session.findUnique({
      where: { id: parsed.data },
      select: { userId: true },
    });
    await prisma.session.deleteMany({ where: { id: parsed.data } });
    if (session) {
      logger.info("logout", { userId: String(session.userId), requestId: c.get("requestId") });
    }
  }
  return c.body(null, 204);
});
