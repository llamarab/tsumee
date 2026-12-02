// ブラウザ(Client Components)から API のデータを読むための関数。React Query の queryFn で使う。
// API を直接ではなく、web の中継口(app/api/[...path]/route.ts)を通して呼ぶ。
// サーバー側(Server Components・サーバーアクション)では、こちらではなく lib/api.ts の api() を使う

/** API のエラー({ error: "..." })を持たせた例外。React Query の error に入る */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/**
 * GET でデータを取る。path は API のパス("/groups/3" など)。
 * 失敗したら ApiError を投げる(React Query は例外が投げられると「エラー」として扱う)
 */
export async function apiGet<T>(path: string): Promise<T> {
  // Cookie は同じドメインなので自動で送られる
  const res = await fetch(`/api${path}`, { cache: "no-store" });
  if (!res.ok) {
    throw new ApiError(await errorMessage(res), res.status);
  }
  return (await res.json()) as T;
}

async function errorMessage(res: Response): Promise<string> {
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
  return "読み込めませんでした。時間をおいてもう一度お試しください";
}
