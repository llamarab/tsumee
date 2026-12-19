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
 * 記事を書く画面(/home と記事の編集画面)で、入力欄と投稿ボタンをまとめる白いカード。
 * LP の「記事を書く画面の見本」(components/landing/AppPreview.tsx)と同じ見た目(角丸・細い枠・橙がかった薄い影)
 */
export const articleCard =
  "rounded-2xl border border-border bg-card p-5 shadow-xl shadow-primary/10 sm:p-6";

/**
 * 記事の本文の入力欄(/home と記事の編集画面)。白いカード(articleCard)の中に置くので、箱にはせず、
 * 枠も背景も付けずにカードの白にそのまま書く形にする。
 * 入力し忘れたときも赤い枠は出さず、下のエラーの文で知らせる
 */
export const articleBodyField =
  "h-auto min-h-0 rounded-none border-0 bg-transparent px-0 py-2 shadow-none aria-invalid:ring-0 dark:bg-transparent";

/**
 * 記事以外の入力欄(グループ名・説明など)で、記事の入力欄と同じ見た目にするときの文字の指定。
 * articleField と組み合わせて使う(フォントは記事用ではなく、ふつうの文字)
 */
export const fieldText = "text-base/normal md:text-base/normal";

/**
 * 記事タイトルの入力欄の見た目。箱にはせず、細い下線だけを引いて、その上に書く形にする
 * (白いカード articleCard の中に置く)。入力中は、下線の灰色を少し濃くするだけにする。
 * 文字の位置が本文とずれないよう、左右の余白は本文の入力欄と同じ(0)にしている。
 * 入力し忘れたときは、四角い赤い枠ではなく、下線を赤くする
 */
export const articleTitleField =
  "h-auto min-h-0 rounded-none border-0 border-b border-border bg-transparent px-0 py-2 shadow-none focus-visible:border-neutral-400 aria-invalid:ring-0 aria-invalid:focus-visible:border-destructive dark:border-input dark:bg-transparent";
