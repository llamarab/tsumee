import { Hono, type Context } from "hono";
import type { RequestIdVariables } from "hono/request-id";
import { getCookie } from "hono/cookie";
import { SESSION_COOKIE_NAME, sessionTokenSchema } from "@tsumee/shared/session";
import {
  chooseUsernameSchema,
  firstError,
  googleLoginSchema,
  loginEmailSchema,
  loginTokenSchema,
  resendLoginCodeSchema,
  verifyLoginCodeSchema,
} from "@tsumee/shared/validation";
import { exchangeGoogleCode } from "../google";
import { readJson } from "../http";
import { logger } from "../logger";
import {
  chooseUsername,
  findPendingLogin,
  loginWithGoogle,
  logout,
  requestLoginCode,
  resendLoginCode,
  verifyLoginCode,
  type ChooseUsernameError,
  type LoginResult,
  type VerifyLoginCodeError,
} from "../services/authService";

// ログイン・ログアウトの API(Controller)。パスワードは使わず、メールの認証コードか Google でログインする。
// 処理の中身は services/authService.ts。ログはリクエスト ID と一緒に、ここで出す。
// セッションのトークンを返したら、ブラウザに Cookie を保存するのは web の役目(ブラウザが話す相手は web だけなので)
export const auth = new Hono<{ Variables: RequestIdVariables }>();

// エラーを出したときのログ(メールアドレスなどの個人の情報は出さない)
function logError(message: string, error: unknown, requestId: string) {
  const err = error instanceof Error ? error : new Error(String(error));
  logger.error(`${message}: ${err.message}`, { stack: err.stack, requestId });
}

const MAIL_FAILED = "メールを送れませんでした。時間をおいて、もう一度お試しください";
const PENDING_NOT_FOUND = "ログインの手続きが見つかりません。最初からやり直してください";

/**
 * ログインの手続きの結果を、レスポンスの形にする。
 * - ログインできた: { status: "logged_in", token, expiresAt }(セッションのトークン)
 * - 初めての人: { status: "needs_username", loginToken }(ユーザー名を決める画面の目印)
 */
function loginResponse(c: Context<{ Variables: RequestIdVariables }>, result: LoginResult) {
  if (result.status === "needs_username") {
    return c.json({ status: result.status, loginToken: result.loginToken });
  }
  logger.info("login", { userId: String(result.userId), requestId: c.get("requestId") });
  return c.json({
    status: result.status,
    token: result.session.token,
    expiresAt: result.session.expiresAt.toISOString(),
  });
}

// ログイン(1/3)。認証コードをメールで送り、コード入力の画面で使う目印(token)を返す。
// 登録済みかどうかに関係なく、同じ返事にする(登録されているメールアドレスを外から探れないように)
auth.post("/login/code", async (c) => {
  const parsed = loginEmailSchema.safeParse(await readJson(c));
  if (!parsed.success) {
    return c.json({ error: firstError(parsed.error) }, 400);
  }

  const result = await requestLoginCode(parsed.data.email);
  if (!result.ok) {
    logError("login mail failed", result.error, c.get("requestId"));
    return c.json({ error: MAIL_FAILED }, 503);
  }

  logger.info("login code sent", { requestId: c.get("requestId") });
  return c.json({ token: result.token }, 201);
});

// 次の画面に出す、手続きの中身(メールアドレス・コード入力待ちかユーザー名入力待ちか・名前の候補)
auth.get("/login/:token", async (c) => {
  const token = loginTokenSchema.safeParse(c.req.param("token"));
  const pending = token.success ? await findPendingLogin(token.data) : null;
  if (!pending) {
    return c.json({ error: PENDING_NOT_FOUND }, 404);
  }
  return c.json(pending);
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
} as const satisfies Record<VerifyLoginCodeError, { status: number; message: string }>;

// ログイン(2/3)。認証コードを確かめる。登録済みの人はここでログイン、初めての人はユーザー名の入力へ
auth.post("/login/verify", async (c) => {
  const parsed = verifyLoginCodeSchema.safeParse(await readJson(c));
  if (!parsed.success) {
    return c.json({ error: firstError(parsed.error) }, 400);
  }

  const verified = await verifyLoginCode(parsed.data);
  if (!verified.ok) {
    // 総当たりされていないかを後で調べられるように残す
    logger.warn("login verify failed", { reason: verified.reason, requestId: c.get("requestId") });
    const { status, message } = VERIFY_ERRORS[verified.reason];
    return c.json({ error: message }, status);
  }
  return loginResponse(c, verified.result);
});

// 認証コードを送り直す
auth.post("/login/resend", async (c) => {
  const parsed = resendLoginCodeSchema.safeParse(await readJson(c));
  if (!parsed.success) {
    return c.json({ error: firstError(parsed.error) }, 400);
  }

  const result = await resendLoginCode(parsed.data.token);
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
        logError("login mail failed", result.error, c.get("requestId"));
        return c.json({ error: MAIL_FAILED }, 503);
    }
  }

  logger.info("login code resent", { requestId: c.get("requestId") });
  return c.body(null, 204);
});

const USERNAME_ERRORS = {
  not_found: { status: 404, message: PENDING_NOT_FOUND },
  expired: {
    status: 410,
    message: "ユーザー名を決める期限が切れました。最初からやり直してください",
  },
  email_taken: {
    status: 409,
    message: "このメールアドレスは既に登録されています。もう一度ログインしてください",
  },
} as const satisfies Record<ChooseUsernameError, { status: number; message: string }>;

// ログイン(3/3、初めての人だけ)。ユーザー名を決めたら、ユーザーを作ってログインする
auth.post("/login/username", async (c) => {
  const parsed = chooseUsernameSchema.safeParse(await readJson(c));
  if (!parsed.success) {
    return c.json({ error: firstError(parsed.error) }, 400);
  }

  const result = await chooseUsername(parsed.data);
  if (!result.ok) {
    const { status, message } = USERNAME_ERRORS[result.reason];
    return c.json({ error: message }, status);
  }

  logger.info("signup", { userId: String(result.userId), requestId: c.get("requestId") });
  return loginResponse(c, { status: "logged_in", userId: result.userId, session: result.session });
});

// Google でログイン。web が Google から受け取ったコードを、ここで Google に渡してアカウントの情報に換える
auth.post("/google", async (c) => {
  const parsed = googleLoginSchema.safeParse(await readJson(c));
  if (!parsed.success) {
    return c.json({ error: firstError(parsed.error) }, 400);
  }

  let profile;
  try {
    profile = await exchangeGoogleCode(parsed.data);
  } catch (error) {
    logError("google login failed", error, c.get("requestId"));
    return c.json({ error: "Google でログインできませんでした。もう一度お試しください" }, 502);
  }

  const result = await loginWithGoogle(profile);
  if (!result.ok) {
    logger.warn("google login rejected", { reason: result.reason, requestId: c.get("requestId") });
    return c.json(
      {
        error:
          result.reason === "email_not_verified"
            ? "Google でメールアドレスの確認が済んでいないため、ログインできません"
            : "このメールアドレスは、別の Google アカウントで登録されています",
      },
      result.reason === "email_not_verified" ? 403 : 409,
    );
  }
  return loginResponse(c, result.result);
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
