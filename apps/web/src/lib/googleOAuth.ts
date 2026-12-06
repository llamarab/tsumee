import crypto from "node:crypto";

// Google でのログイン(OAuth 2.0 + PKCE)の、web 側で使うもの。
// Google とコードのやり取りをするのは API(apps/api/src/google.ts)。web は入口と戻り先だけを受け持つ

/** ログインを始めてから戻ってくるまでの間、確かめ用の値を入れておく Cookie */
export const GOOGLE_OAUTH_COOKIE = "google_oauth";
/** その Cookie の有効期間(10分。Google の画面で迷っていても足りるように) */
export const GOOGLE_OAUTH_COOKIE_MAX_AGE = 60 * 10;

/** Cookie に入れておく値 */
export type GoogleOAuthState = {
  /** なりすまし(CSRF)対策。Google から戻ってきた ?state= と同じかを確かめる */
  state: string;
  /** PKCE の確かめ用の文字列。API がコードを換えるときに Google へ渡す */
  codeVerifier: string;
  /** ログインのあとに戻るページ */
  next: string | null;
};

/** 推測できないランダムな文字列(43文字。PKCE の決まりの文字だけ) */
export function randomUrlSafe(): string {
  return crypto.randomBytes(32).toString("base64url");
}

/** PKCE の code_challenge(code_verifier の SHA-256 を base64url にしたもの) */
export function codeChallenge(codeVerifier: string): string {
  return crypto.createHash("sha256").update(codeVerifier).digest("base64url");
}

/**
 * Google から戻ってくる先の URL。Google Cloud に登録したものと、一字一句同じでないといけない。
 * 本番では APP_URL(例: https://example.com)を設定する。無ければ、今のリクエストの URL から作る
 */
export function googleRedirectUri(requestOrigin: string): string {
  return `${process.env.APP_URL ?? requestOrigin}/auth/google/callback`;
}
