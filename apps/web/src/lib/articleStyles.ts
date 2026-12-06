// 記事のタイトルと本文の見た目。投稿ページと、書くときの入力欄(/home)で共通にして、
// 書いている途中から投稿後に近い見え方になるようにしている。
// ここを変えると、両方の見た目が一緒に変わる
//
// md: 付きの指定も並べているのは、入力欄の部品が広い画面で文字を小さくする指定
// (md:text-xs など)を持っていて、それを打ち消すため

/** 記事タイトルの文字の見た目 */
// グループページのグループ名(text-xl/snug)と同じ大きさにそろえている。
// フォントは font-article-title(今はアプリ全体と同じ Zen Kaku Gothic New)。タイトルだけ別のフォントにしたいときはそこを変える
export const articleTitleText = "font-article-title text-xl/snug md:text-xl/snug";

/** 記事本文の文字の見た目(改行はそのまま表示する) */
export const articleBodyText =
  "font-article text-base/normal md:text-base/normal whitespace-pre-wrap";

/**
 * 記事を書く入力欄の見た目。白い背景に太めの灰色の枠を付け、薄い橙のページの上でどこまでが入力欄かわかるようにする。
 * 入力中は橙で目立たせず、枠の灰色を少し濃くするだけにする。
 * 上の文字の見た目と組み合わせて使う
 */
export const articleField =
  "h-auto min-h-0 rounded-md border-2 border-neutral-300 bg-card px-3 py-2 shadow-none focus-visible:border-neutral-400 dark:border-input dark:bg-muted/40";

/**
 * 記事の本文の入力欄(/home と記事の編集画面)。白い背景だけにして、枠は付けない。
 * 白い背景で、薄い橙のページの上でどこまでが入力欄かはわかるようにしている
 */
export const articleBodyField =
  "h-auto min-h-0 rounded-md border-0 bg-card px-3 py-2 shadow-none dark:bg-muted/40";

/**
 * 記事以外の入力欄(グループ名・説明など)で、記事の入力欄と同じ見た目にするときの文字の指定。
 * articleField と組み合わせて使う(フォントは記事用ではなく、ふつうの文字)
 */
export const fieldText = "text-base/normal md:text-base/normal";

/**
 * 記事タイトルの入力欄の見た目。箱にはせず、下線だけを引いて、その上に書く形にする。
 * 背景はページと同じ(透明)にし、下線は本文の入力欄の枠と同じ太めの灰色にそろえる。
 * 文字の位置が本文とずれないよう、左右の余白は本文の入力欄と同じにしている
 */
export const articleTitleField =
  "h-auto min-h-0 rounded-none border-0 border-b-2 border-neutral-300 bg-transparent px-3 py-2 shadow-none focus-visible:border-neutral-400 dark:border-input dark:bg-transparent";
