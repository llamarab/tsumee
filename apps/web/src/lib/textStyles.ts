// 太字で目立たせる文字の見た目。サイドバーのカテゴリ(記事を書く・投稿一覧・グループ)と、
// メイン画面の太字(ページの見出し・記事のタイトルなど)で同じものを使う
export const emphasisText = "font-bold tracking-wider text-foreground/75";

/**
 * ページの見出し(h1)の見た目。投稿一覧・ログイン・フォームの画面などで同じにする
 * (中央寄せ・やや大きい・太字)。トップのロゴ・記事のタイトル・グループ名は別
 */
export const pageTitleText = `text-center text-lg/snug ${emphasisText}`;
