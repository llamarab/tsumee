// E2E テスト用の環境変数を作る。
// 普段の開発(Pi の DB・ポート 3000/4000)とぶつからないように、
// Mac のローカル MySQL の「テスト専用の DB」と、別のポート(3100/4100)を使う。
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { tmpdir } from "node:os";
import path from "node:path";

export const E2E_WEB_PORT = 3100;
export const E2E_API_PORT = 4100;
const E2E_DB_NAME = "noname_e2e";
const LOCAL_HOSTS = ["localhost", "127.0.0.1", "::1"];

function loadE2eEnv() {
  // 接続先(ユーザー名・パスワードなど)は、ローカル DB 用の .env.db-local を使い、DB 名だけ差し替える。
  // CI などで .env.db-local が無いときは、環境変数に直接入っている値を使う
  let base: Record<string, string | undefined> = process.env;
  try {
    base = { ...parseEnv(readFileSync(".env.db-local", "utf8")) };
  } catch {
    // .env.db-local が無い
  }

  const databaseUrl = new URL(base.DATABASE_URL ?? "");
  databaseUrl.pathname = `/${E2E_DB_NAME}`;

  const env = {
    DATABASE_URL: databaseUrl.toString(),
    DB_HOST: base.DB_HOST ?? "",
    DB_PORT: base.DB_PORT ?? "",
    DB_USER: base.DB_USER ?? "",
    DB_PASSWORD: base.DB_PASSWORD ?? "",
    DB_NAME: E2E_DB_NAME,
    API_PORT: String(E2E_API_PORT),
    API_URL: `http://127.0.0.1:${E2E_API_PORT}`,
    // テスト用の web は、普段の開発の .next/dev とは別のフォルダにビルドする
    NEXT_DIST_DIR: ".next/e2e",
    // 登録の認証コードのメールは、Mac の Mailpit に送る(テストは Mailpit の API でコードを読む)
    SMTP_HOST: "127.0.0.1",
    SMTP_PORT: "1025",
    MAIL_FROM: "Tsumee <noreply@noname.local>",
    // アイコンの写真は S3 ではなく、テスト用のフォルダに置く
    S3_BUCKET: "",
    LOCAL_STORAGE_DIR: path.join(tmpdir(), "noname-e2e-storage"),
    // 本物の Google には問い合わせない(キーが無いときの動きだけを確かめる)
    GOOGLE_CLIENT_ID: "",
    GOOGLE_CLIENT_SECRET: "",
  };

  // 安全装置: ローカルの、テスト専用の DB でなければ止める(Pi の DB にテストのデータを書かないため)
  if (!LOCAL_HOSTS.includes(env.DB_HOST) || !LOCAL_HOSTS.includes(databaseUrl.hostname)) {
    throw new Error(`E2E テストはローカルの DB でしか動かせません(接続先: ${env.DB_HOST})`);
  }
  if (!env.DB_NAME.endsWith("_e2e") || databaseUrl.pathname !== `/${E2E_DB_NAME}`) {
    throw new Error(`E2E テストの DB 名は _e2e で終わる必要があります(DB 名: ${env.DB_NAME})`);
  }

  return env;
}

export const e2eEnv = loadE2eEnv();
