// 記事のタイトルと本文の見た目。投稿ページと、書くときの入力欄(/home)で共通にして、
// 書いている途中から投稿後に近い見え方になるようにしている。
// ここを変えると、両方の見た目が一緒に変わる
//
// md: 付きの指定も並べているのは、入力欄の部品が広い画面で文字を小さくする指定
// (md:text-xs など)を持っていて、それを打ち消すため

/** 記事タイトルの文字の見た目 */
// グループページのグループ名(text-xl/snug)と同じ大きさにそろえている
export const articleTitleText = "font-article text-xl/snug md:text-xl/snug";

/** 記事本文の文字の見た目(改行はそのまま表示する) */
export const articleBodyText =
  "font-article text-base/normal md:text-base/normal whitespace-pre-wrap";

/**
 * 記事を書く入力欄の見た目。枠は消し、どこまでが入力欄かわかるよう薄い背景色だけ付ける。
 * 上の文字の見た目と組み合わせて使う
 */
export const articleField =
  "h-auto min-h-0 rounded-md border-0 bg-muted/60 px-3 py-2 shadow-none focus-visible:ring-2 focus-visible:ring-ring/30 dark:bg-muted/40";

/**
 * 記事以外の入力欄(グループ名・説明など)で、記事の入力欄と同じ見た目にするときの文字の指定。
 * articleField と組み合わせて使う(フォントは記事用ではなく、ふつうの文字)
 */
export const fieldText = "text-base/normal md:text-base/normal";
