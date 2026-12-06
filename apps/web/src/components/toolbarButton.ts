import { cn } from "@/lib/utils";

/**
 * 投稿一覧の上に並ぶアイコンのボタン(検索・日付ごと・リスト・カード)と、グループのランチャーのボタンの見た目。
 * Button の variant="ghost" size="icon" と組み合わせて使う。
 * - 枠は出さない(ホバーしても)
 * - 選んでいる(押されている)ものは、白い板(影付き)と橙のアイコンで、ひと目でわかるようにする
 *   (カレンダーの「月｜日」の切り替えと同じ見た目)
 * - 選んでいないものは灰色のアイコンにし、ホバーで少し濃くする
 * - 形は丸。押すと少し縮み、離すとポンと弾んで戻る(視差効果を減らす設定では、弾まない)
 */
export function toolbarButtonClass(selected: boolean) {
  return cn(
    "rounded-full hover-frame:border-transparent [&_svg:not([class*='size-'])]:size-4.5",
    // 弾む動き(大きさ)は 0.3 秒。選んだときの色・背景・影の変化は、前と同じ 0.15 秒ですぐ切り替える
    "[transition:scale_300ms_cubic-bezier(0.34,1.56,0.64,1),background-color_150ms_ease-out,color_150ms_ease-out,box-shadow_150ms_ease-out] active:scale-85 active:[transition-duration:75ms] motion-reduce:transition-none motion-reduce:active:scale-100",
    selected
      ? // メニューを開いている間(aria-expanded)の ghost の灰色の背景も、白で上書きする
        "bg-card text-primary shadow-sm hover:bg-card hover:text-primary aria-expanded:bg-card aria-expanded:text-primary"
      : "text-muted-foreground hover:bg-muted hover:text-foreground",
  );
}
