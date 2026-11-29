import * as z from "zod";

// ログインのセッションに関する決まりごと。web と api の両方から使う

export const SESSION_COOKIE_NAME = "session";

// セッションのトークン(crypto.randomBytes(32) を16進数にした64文字)。
// 形がおかしい Cookie は、DB に問い合わせずに「ログインしていない」扱いにする
export const sessionTokenSchema = z.string().regex(/^[0-9a-f]{64}$/);
