// 「一度だけ出すメッセージ」(フラッシュメッセージ)の一覧。
// 操作のあとに別のページへ移動するとき、サーバーが Cookie にキーを入れておき、
// 移動した先でブラウザ(components/FlashToast.tsx)がトーストで出す。
//
// Cookie に入れるのは下のキーだけで、表示する文はここから引く。
// (Cookie の中身は書き換えられるので、文をそのまま入れると好きな文を出されてしまう)

export const FLASH_COOKIE_NAME = "flash";

/**
 * Cookie の設定(lib/flash.ts と proxy.ts で使う)。
 * 移動した先ですぐ読むので、有効期間は短くてよい(読まれなかったときに、後で急に出ないようにする)
 */
export const flashCookieOptions = {
  path: "/",
  maxAge: 30,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  // ブラウザ(FlashToast)が読んで消すので httpOnly にはしない。中身はキーだけで秘密の情報はない
  httpOnly: false,
} as const;

export const FLASH_MESSAGES = {
  "post-created": "投稿しました",
  "post-updated": "保存しました",
  "post-visibility-updated": "公開範囲を変更しました",
  "post-deleted": "投稿を削除しました",
  "post-removed-from-groups": "投稿をグループから外しました",
  "group-created": "グループを作成しました",
  "group-created-without-avatar": "グループを作成しました（アイコンは設定できませんでした）",
  "group-updated": "グループを保存しました",
  "group-deleted": "グループを削除しました",
  "group-joined": "グループに参加しました",
  "group-left": "グループを抜けました",
  "login-required": "ログインしてください",
  "account-deleted": "アカウントを削除しました",
  "logged-out": "ログアウトしました",
  // Google でのログインがうまくいかなかったとき(ログイン画面に戻して出す)
  "google-unavailable": "Google でのログインは、まだ使えません",
  "google-cancelled": "Google でのログインをやめました",
  "google-failed": "Google でログインできませんでした。もう一度お試しください",
  "google-unverified": "Google でメールアドレスの確認が済んでいないため、ログインできません",
  "google-mismatch": "このメールアドレスは、別の Google アカウントで登録されています",
} as const;

export type FlashKey = keyof typeof FLASH_MESSAGES;

/** アイコンの代わりに絵文字を出すお知らせ(ポンと弾んで出る。FlashToast) */
export const FLASH_EMOJI: Partial<Record<FlashKey, string>> = {
  "post-created": "🎉",
  "post-deleted": "🗑️",
};

// 「ログインしてください」などはお知らせ(info)、Google のログインの失敗はエラー(error)、
// ほかは成功(success)として出す
export const FLASH_INFO_KEYS: readonly FlashKey[] = ["login-required", "google-cancelled"];
export const FLASH_ERROR_KEYS: readonly FlashKey[] = [
  "google-unavailable",
  "google-failed",
  "google-unverified",
  "google-mismatch",
];

export function isFlashKey(value: string): value is FlashKey {
  return Object.hasOwn(FLASH_MESSAGES, value);
}
