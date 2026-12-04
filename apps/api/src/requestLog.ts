import { createMiddleware } from "hono/factory";
import type { ErrorHandler } from "hono";
import type { RequestIdVariables } from "hono/request-id";
import type { AuthEnv } from "./auth";
import { logger } from "./logger";

export type LogEnv = { Variables: AuthEnv["Variables"] & RequestIdVariables };

/**
 * リクエストが終わるたびに、1行のログを出すミドルウェア。
 * 結果(ステータス)でレベルを分ける: 500 台は error、400 台は warn、それ以外は info。
 * パスだけを出し、クエリ文字列(?q= の検索の言葉など)は出さない
 */
export const requestLog = createMiddleware<LogEnv>(async (c, next) => {
  const start = performance.now();
  await next();
  const ms = Math.round(performance.now() - start);
  const status = c.res.status;
  const level = status >= 500 ? "error" : status >= 400 ? "warn" : "info";
  // ログインが必要な API では、requireLogin がユーザーを入れている
  const user = c.get("user");

  logger.log(level, `${c.req.method} ${c.req.path} ${status} ${ms}ms`, {
    method: c.req.method,
    path: c.req.path,
    status,
    ms,
    // ユーザー ID は BigInt なので、JSON にできるよう文字列にする
    userId: user ? String(user.id) : undefined,
    requestId: c.get("requestId"),
  });
});

/**
 * 想定していないエラー(500)のときに呼ばれる。エラーの文と発生箇所(スタック)をログに出し、
 * 中身は見せずに 500 を返す(ログのリクエスト ID で、どのリクエストかを探せる)
 */
export const handleError: ErrorHandler<LogEnv> = (err, c) => {
  const user = c.get("user");
  logger.error(err.message, {
    stack: err.stack,
    method: c.req.method,
    path: c.req.path,
    userId: user ? String(user.id) : undefined,
    requestId: c.get("requestId"),
  });
  return c.json({ error: "サーバーでエラーが発生しました" }, 500);
};
