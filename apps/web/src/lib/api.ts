import { cookies } from "next/headers";
import { SESSION_COOKIE_NAME } from "@/lib/constants";

// API(apps/api)を呼ぶための共通の関数。
// ブラウザは API と直接は話さず、web のサーバー(Server Components・Server Actions)から呼ぶ。
// next/headers を使うので、サーバー側のファイルからだけ import すること

const API_URL = process.env.API_URL ?? "http://127.0.0.1:4000";

type ApiOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  // 本文(JSON にして送る)
  body?: unknown;
  // 本文をそのまま送る(画像など)。body とは一緒に使わない
  raw?: { data: ArrayBuffer; contentType: string };
};

// ブラウザから来たセッションの Cookie を API に転送して呼び出す。
// 戻り値は fetch の Response(呼んだ側で res.ok や res.status を見る)
export async function api(path: string, options: ApiOptions = {}): Promise<Response> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  const headers: Record<string, string> = {};
  if (token) {
    headers.cookie = `${SESSION_COOKIE_NAME}=${token}`;
  }
  if (options.body !== undefined) {
    headers["content-type"] = "application/json";
  } else if (options.raw) {
    headers["content-type"] = options.raw.contentType;
  }

  return fetch(`${API_URL}${path}`, {
    method: options.method ?? "GET",
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : options.raw?.data,
    // ログイン中のユーザーなど、人ごとに違うデータなので、キャッシュしない
    cache: "no-store",
  });
}

// API のエラー文({ error: "..." })を取り出す。取り出せなければ決まった文言にする
export async function apiError(res: Response): Promise<string> {
  try {
    const data: unknown = await res.json();
    if (
      typeof data === "object" &&
      data !== null &&
      "error" in data &&
      typeof data.error === "string"
    ) {
      return data.error;
    }
  } catch {
    // JSON ではない
  }
  return "エラーが発生しました。時間をおいてもう一度お試しください";
}
