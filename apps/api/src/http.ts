import type { Context } from "hono";
import type { AvatarImageError } from "./services/avatarService";

// リクエストの本文(JSON)を読む。JSON のオブジェクトとして読めなければ {} を返す。
// (そのあと zod のチェックで、各項目が「入力内容が正しくありません」になる。
//  null や配列をそのまま渡すと、zod の英語のエラー文になってしまうため)
export async function readJson(c: Context): Promise<Record<string, unknown>> {
  try {
    const body: unknown = await c.req.json();
    if (typeof body === "object" && body !== null && !Array.isArray(body)) {
      return body as Record<string, unknown>;
    }
  } catch {
    // JSON として読めない
  }
  return {};
}

// アイコンの写真を受け取れなかったときのエラー(自分のアイコン・グループのアイコンで同じ文)
export const AVATAR_ERRORS: Record<AvatarImageError, string> = {
  empty: "画像を選んでください",
  too_large: "画像が大きすぎます",
  not_image: "この画像は使えません。JPEG・PNG・WebP の画像を選んでください",
};

// アイコンの画像を返すときのヘッダー。
// URL に写真の版(?v=)が入っていて、写真を変えると URL も変わるので、ブラウザに長く覚えさせてよい。
// 人によって見られるかが違うので、ブラウザの中だけに覚えさせる(private)
export const avatarImageHeaders = {
  "content-type": "image/webp",
  "cache-control": "private, max-age=31536000, immutable",
  "x-content-type-options": "nosniff",
};
