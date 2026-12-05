import { Hono } from "hono";
import { getCookie } from "hono/cookie";
import { SESSION_COOKIE_NAME } from "@noname/shared/session";
import {
  changeEmailSchema,
  changePasswordSchema,
  deleteAccountSchema,
  emailChangeCodeSchema,
  firstError,
  updateSettingsSchema,
  updateUsernameSchema,
} from "@noname/shared/validation";
import { requireLogin, type AuthEnv } from "../auth";
import { readJson } from "../http";
import { logger } from "../logger";
import {
  cancelEmailChange,
  changePassword,
  deleteAccount,
  findPendingEmail,
  requestEmailChange,
  resendEmailChangeCode,
  updateUsername,
  verifyEmailChange,
  type RequestEmailChangeError,
  type VerifyEmailChangeError,
} from "../services/accountService";
import { listMyGroups, updateSettings } from "../services/meService";

// ログイン中のユーザー自身の API(Controller。すべてログインが必要)。
// 処理の中身は services/meService.ts
export const me = new Hono<AuthEnv>();
me.use("*", requireLogin);

// ログイン中のユーザー(ログインのチェックで取り出したものをそのまま返すので、Service は使わない)
me.get("/", (c) => {
  const user = c.get("user");
  // パスワードのハッシュなどは返さない。
  // id は BigInt で、JSON にそのままでは入らないので文字列にする
  return c.json({
    id: user.id.toString(),
    username: user.username,
    email: user.email,
    postListView: user.postListView,
    confirmPrivatePost: user.confirmPrivatePost,
  });
});

// 参加しているグループ(参加した順)。
// 投稿先を選ぶとき・サイドバーで使う。サイドバーのアイコン用に、メンバーの名前(参加した順)も返す
me.get("/groups", async (c) => {
  const user = c.get("user");
  const groups = await listMyGroups(user.id);
  return c.json(groups.map((g) => ({ ...g, id: Number(g.id) })));
});

// 設定の変更(投稿一覧の表示方法、投稿先なしで投稿するときの確認ダイアログ)。変える項目だけを送る
me.patch("/settings", async (c) => {
  const user = c.get("user");
  const parsed = updateSettingsSchema.safeParse(await readJson(c));
  if (!parsed.success) {
    return c.json({ error: firstError(parsed.error) }, 400);
  }

  await updateSettings(user.id, parsed.data);
  return c.body(null, 204);
});

// ---- 登録内容の変更・アカウントの削除(処理の中身は services/accountService.ts) ----

const INVALID_PASSWORD = "パスワードが間違っています";
const MAIL_FAILED = "メールを送れませんでした。時間をおいて、もう一度お試しください";

// メールを送れなかったときのログ(送り先のアドレスは出さない)
function logMailError(error: unknown, requestId: string) {
  const err = error instanceof Error ? error : new Error(String(error));
  logger.error(`email change mail failed: ${err.message}`, { stack: err.stack, requestId });
}

// ユーザー名の変更
me.patch("/username", async (c) => {
  const parsed = updateUsernameSchema.safeParse(await readJson(c));
  if (!parsed.success) {
    return c.json({ error: firstError(parsed.error) }, 400);
  }
  await updateUsername(c.get("user").id, parsed.data.username);
  return c.body(null, 204);
});

// パスワードの変更。今使っている端末以外のログインは切る
me.put("/password", async (c) => {
  const parsed = changePasswordSchema.safeParse(await readJson(c));
  if (!parsed.success) {
    return c.json({ error: firstError(parsed.error) }, 400);
  }
  const user = c.get("user");
  // ログインのチェックを通っているので、Cookie のセッションは必ずある
  const token = getCookie(c, SESSION_COOKIE_NAME) ?? "";
  const result = await changePassword(user, parsed.data, token);
  if (!result.ok) {
    logger.warn("password change failed", {
      userId: String(user.id),
      requestId: c.get("requestId"),
    });
    return c.json({ error: "今のパスワードが間違っています" }, 400);
  }
  logger.info("password changed", { userId: String(user.id), requestId: c.get("requestId") });
  return c.body(null, 204);
});

// メールアドレスの変更待ち(新しいアドレス。なければ null)
me.get("/email-change", async (c) => {
  return c.json({ newEmail: await findPendingEmail(c.get("user").id) });
});

const REQUEST_EMAIL_ERRORS = {
  invalid_password: { status: 400, message: INVALID_PASSWORD },
  same_email: { status: 400, message: "今と同じメールアドレスです" },
  email_taken: { status: 409, message: "このメールアドレスは既に登録されています" },
} as const satisfies Record<RequestEmailChangeError, { status: number; message: string }>;

// メールアドレスの変更を始める(新しいアドレスに認証コードを送る)
me.post("/email-change", async (c) => {
  const parsed = changeEmailSchema.safeParse(await readJson(c));
  if (!parsed.success) {
    return c.json({ error: firstError(parsed.error) }, 400);
  }
  const user = c.get("user");
  const result = await requestEmailChange(user, parsed.data);
  if (!result.ok) {
    switch (result.reason) {
      case "too_soon":
        return c.json(
          { error: `コードの送信は、${result.retryAfterSeconds}秒たってからお試しください` },
          429,
        );
      case "mail_failed":
        logMailError(result.error, c.get("requestId"));
        return c.json({ error: MAIL_FAILED }, 503);
      default: {
        const { status, message } = REQUEST_EMAIL_ERRORS[result.reason];
        return c.json({ error: message }, status);
      }
    }
  }
  logger.info("email change code sent", { userId: String(user.id), requestId: c.get("requestId") });
  return c.body(null, 204);
});

const VERIFY_EMAIL_ERRORS = {
  not_found: {
    status: 404,
    message: "メールアドレスの変更の手続きが見つかりません。最初からやり直してください",
  },
  too_many_attempts: {
    status: 429,
    message:
      "認証コードを続けて間違えたため、このコードは使えなくなりました。コードを再送してください",
  },
  expired: { status: 410, message: "認証コードの有効期限が切れています。コードを再送してください" },
  invalid_code: { status: 400, message: "認証コードが違います" },
  email_taken: { status: 409, message: "このメールアドレスは既に登録されています" },
} as const satisfies Record<VerifyEmailChangeError, { status: number; message: string }>;

// メールアドレスの変更の認証コードを確かめる。合っていたら変える
me.post("/email-change/verify", async (c) => {
  const parsed = emailChangeCodeSchema.safeParse(await readJson(c));
  if (!parsed.success) {
    return c.json({ error: firstError(parsed.error) }, 400);
  }
  const user = c.get("user");
  const result = await verifyEmailChange(user.id, parsed.data.code);
  if (!result.ok) {
    logger.warn("email change verify failed", {
      reason: result.reason,
      userId: String(user.id),
      requestId: c.get("requestId"),
    });
    const { status, message } = VERIFY_EMAIL_ERRORS[result.reason];
    return c.json({ error: message }, status);
  }
  logger.info("email changed", { userId: String(user.id), requestId: c.get("requestId") });
  return c.body(null, 204);
});

// メールアドレスの変更の認証コードを送り直す
me.post("/email-change/resend", async (c) => {
  const user = c.get("user");
  const result = await resendEmailChangeCode(user.id);
  if (!result.ok) {
    switch (result.reason) {
      case "not_found":
        return c.json({ error: VERIFY_EMAIL_ERRORS.not_found.message }, 404);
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
  return c.body(null, 204);
});

// メールアドレスの変更をやめる
me.delete("/email-change", async (c) => {
  await cancelEmailChange(c.get("user").id);
  return c.body(null, 204);
});

// アカウントの削除。作成者のグループは、ほかの管理者に引き継ぐ
me.delete("/", async (c) => {
  const parsed = deleteAccountSchema.safeParse(await readJson(c));
  if (!parsed.success) {
    return c.json({ error: firstError(parsed.error) }, 400);
  }
  const user = c.get("user");
  const result = await deleteAccount(user, parsed.data.password);
  if (!result.ok) {
    if (result.reason === "invalid_password") {
      return c.json({ error: INVALID_PASSWORD }, 400);
    }
    const names = result.groupNames.map((name) => `「${name}」`).join("");
    return c.json(
      {
        error: `${names}には、あなたのほかに管理者がいません。メンバーを管理者にするか、グループを削除してから、もう一度お試しください`,
      },
      409,
    );
  }
  logger.info("account deleted", { userId: String(user.id), requestId: c.get("requestId") });
  return c.body(null, 204);
});
