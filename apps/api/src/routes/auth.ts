import { Hono } from "hono";
import type { RequestIdVariables } from "hono/request-id";
import { getCookie } from "hono/cookie";
import {
  firstError,
  loginSchema,
  resendSignupCodeSchema,
  signupSchema,
  signupTokenSchema,
  verifySignupSchema,
} from "@noname/shared/validation";
import { SESSION_COOKIE_NAME, sessionTokenSchema } from "@noname/shared/session";
import { readJson } from "../http";
import { logger } from "../logger";
import {
  findPendingSignupEmail,
  login,
  logout,
  resendSignupCode,
  signup,
  verifySignup,
  type VerifySignupError,
} from "../services/authService";

// 登録・ログイン・ログアウトの API(Controller)。
// 処理の中身は services/authService.ts。ログはリクエスト ID と一緒に、ここで出す
export const auth = new Hono<{ Variables: RequestIdVariables }>();

// メールを送れなかったときのログ(送り先のアドレスは出さない)
function logMailError(error: unknown, requestId: string) {
  const err = error instanceof Error ? error : new Error(String(error));
  logger.error(`signup mail failed: ${err.message}`, { stack: err.stack, requestId });
}

const MAIL_FAILED = "メールを送れませんでした。時間をおいて、もう一度お試しください";
const PENDING_NOT_FOUND = "登録の手続きが見つかりません。最初から登録し直してください";

// アカウント登録(1/2)。仮登録して、認証コードをメールで送る。
// コード入力の画面で使う目印(token)を返す
auth.post("/signup", async (c) => {
  const parsed = signupSchema.safeParse(await readJson(c));
  if (!parsed.success) {
    return c.json({ error: firstError(parsed.error) }, 400);
  }

  const result = await signup(parsed.data);
  if (!result.ok) {
    if (result.reason === "mail_failed") {
      logMailError(result.error, c.get("requestId"));
      return c.json({ error: MAIL_FAILED }, 503);
    }
    return c.json({ error: "このメールアドレスは既に登録されています" }, 409);
  }

  logger.info("signup code sent", { requestId: c.get("requestId") });
  return c.json({ token: result.token }, 201);
});

// コード入力の画面に出す、仮登録のメールアドレス
auth.get("/signup/:token", async (c) => {
  const token = signupTokenSchema.safeParse(c.req.param("token"));
  const email = token.success ? await findPendingSignupEmail(token.data) : null;
  if (!email) {
    return c.json({ error: PENDING_NOT_FOUND }, 404);
  }
  return c.json({ email });
});

// コードが違ったときなどの、状態と文
const VERIFY_ERRORS = {
  not_found: { status: 404, message: PENDING_NOT_FOUND },
  too_many_attempts: {
    status: 429,
    message:
      "認証コードを続けて間違えたため、このコードは使えなくなりました。コードを再送してください",
  },
  expired: {
    status: 410,
    message: "認証コードの有効期限が切れています。コードを再送してください",
  },
  invalid_code: { status: 400, message: "認証コードが違います" },
  email_taken: { status: 409, message: "このメールアドレスは既に登録されています" },
} as const satisfies Record<VerifySignupError, { status: number; message: string }>;

// アカウント登録(2/2)。認証コードが合っていたら、ユーザーを作る
auth.post("/signup/verify", async (c) => {
  const parsed = verifySignupSchema.safeParse(await readJson(c));
  if (!parsed.success) {
    return c.json({ error: firstError(parsed.error) }, 400);
  }

  const result = await verifySignup(parsed.data);
  if (!result.ok) {
    // 総当たりされていないかを後で調べられるように残す
    logger.warn("signup verify failed", { reason: result.reason, requestId: c.get("requestId") });
    const { status, message } = VERIFY_ERRORS[result.reason];
    return c.json({ error: message }, status);
  }

  logger.info("signup", { userId: String(result.userId), requestId: c.get("requestId") });
  return c.body(null, 201);
});

// 認証コードを送り直す
auth.post("/signup/resend", async (c) => {
  const parsed = resendSignupCodeSchema.safeParse(await readJson(c));
  if (!parsed.success) {
    return c.json({ error: firstError(parsed.error) }, 400);
  }

  const result = await resendSignupCode(parsed.data.token);
  if (!result.ok) {
    switch (result.reason) {
      case "not_found":
        return c.json({ error: PENDING_NOT_FOUND }, 404);
      case "too_soon":
        return c.json(
          { error: `コードの再送は、${result.retryAfterSeconds}秒たってからお試しください` },
          429,
        );
      case "mail_failed":
        logMailError(result.error, c.get("requestId"));
        return c.json({ error: MAIL_FAILED }, 503);
    }
  }

  logger.info("signup code resent", { requestId: c.get("requestId") });
  return c.body(null, 204);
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
