import { cn } from "@/lib/utils";

/**
 * 投稿一覧の上に並ぶアイコンのボタン(検索・日付ごと・リスト・カード)と、グループのランチャーのボタンの見た目。
 * Button の variant="ghost" size="icon" と組み合わせて使う。
 * - 枠は出さない(ホバーしても)
 * - 選んでいる(押されている)ものは、薄い橙の背景と橙のアイコンで、ひと目でわかるようにする
 * - 選んでいないものは灰色のアイコンにし、ホバーで少し濃くする
 */
export function toolbarButtonClass(selected: boolean) {
  return cn(
    "hover-frame:border-transparent [&_svg:not([class*='size-'])]:size-4.5",
    selected
      ? // メニューを開いている間(aria-expanded)の ghost の灰色の背景も、橙で上書きする
        "bg-primary/15 text-primary hover:bg-primary/20 hover:text-primary aria-expanded:bg-primary/15 aria-expanded:text-primary"
      : "text-muted-foreground hover:bg-muted hover:text-foreground",
  );
}
