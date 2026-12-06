// 入力の文字数の上限。サーバーのチェック(validation.ts)と、フォームの maxLength の両方で使う。
// (数字だけで済む所では、validation.ts(zod)を読み込まずにこちらを使う。
//  React Hook Form でチェックするフォームは、validation.ts のスキーマをブラウザでも使っている)
// DB のカラムの長さ(VarChar)以内にしてある
export const LIMITS = {
  username: 20, // DB は VarChar(50)
  email: 255, // DB は VarChar(255)
  groupName: 50, // DB は VarChar(50)
  groupDescription: 1000, // DB は Text
  postTitle: 255, // DB は VarChar(255)
  // DB の Text は 65,535 バイトまで。日本語や絵文字は1文字最大4バイトなので、余裕を持たせる
  postBody: 10000,
  // 投稿の検索キーワード
  searchQuery: 100,
  // 投稿一覧で一度に返す件数(「もっと見る」1回分)と、?limit= で指定できる最大の件数
  postPageSize: 20,
  postPageMax: 50,
  // アイコンの写真。選べる元の写真の大きさと、ブラウザで切り取ってから送る画像の大きさ(バイト)。
  // 送る画像は、サーバーアクションの本文の上限(1MB)に収まるようにする
  avatarSourceBytes: 10 * 1024 * 1024,
  avatarUploadBytes: 900 * 1024,
} as const;
