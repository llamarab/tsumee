import type { NextRequest } from "next/server";
import { api } from "@/lib/api";

/**
 * ブラウザ用の中継口(BFF: Backend For Frontend)。
 *
 * ブラウザは API(apps/api)と直接は話さない(API は外に公開していない)。
 * React Query などブラウザ側でデータを取るときは、同じドメインのここ(/api/...)を呼び、
 * web のサーバーがセッションの Cookie を付けて API に転送する。
 *   ブラウザ → GET /api/groups/3 → (ここ) → GET /groups/3 → API
 *
 * 受け付けるのは読み取り(GET)だけ。データを変える操作は今までどおりサーバーアクションで行う。
 * アイコンの画像(/api/users/:id/avatar)もここを通して読む。
 */
export async function GET(request: NextRequest, ctx: RouteContext<"/api/[...path]">) {
  const { path } = await ctx.params;
  // 各部分をエンコードし直して、"../" などで別の場所を指せないようにする
  const apiPath = "/" + path.map(encodeURIComponent).join("/") + request.nextUrl.search;

  const res = await api(apiPath);

  // API の答え(状態コードと本文)をそのままブラウザに返す。
  // アイコンの画像では、ブラウザに覚えさせる設定(cache-control)なども一緒に渡す
  const headers = new Headers({
    "content-type": res.headers.get("content-type") ?? "application/json",
  });
  for (const name of ["cache-control", "x-content-type-options"]) {
    const value = res.headers.get(name);
    if (value) headers.set(name, value);
  }
  return new Response(res.body, { status: res.status, headers });
}
