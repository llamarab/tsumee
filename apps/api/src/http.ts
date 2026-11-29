import type { Context } from "hono";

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
