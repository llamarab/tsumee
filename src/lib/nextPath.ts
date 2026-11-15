// ログイン後の戻り先(?next=)を扱うための関数

// 戻り先として使ってよいパスなら、そのまま返す。だめなら null を返す。
// サイト内のパス("/"始まり)だけを許可し、外部サイトへ飛ばせる書き方は拒否する
// (オープンリダイレクト対策)
// - "//evil.com"  → ブラウザは「https://evil.com」として扱うので拒否
// - "/\evil.com"  → ブラウザによっては "\" を "/" に読み替えて "//evil.com" になるので、"\" を含むものは拒否
// - 改行などの制御文字 → ヘッダーの細工に使われることがあるので拒否
export function getSafeNextPath(value: unknown): string | null {
  if (typeof value !== "string") return null;
  if (!value.startsWith("/")) return null;
  if (value.startsWith("//")) return null;
  if (/[\\\x00-\x1f\x7f]/.test(value)) return null;
  return value;
}

// 戻り先を付けたページのURLを作る(next が無ければ付けない)
// 例: withNext("/login", "/join/abc") → "/login?next=%2Fjoin%2Fabc"
export function withNext(path: string, next: string | null): string {
  return next ? `${path}?next=${encodeURIComponent(next)}` : path;
}
