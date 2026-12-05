import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { GridViewIcon, ListViewIcon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { toolbarButtonClass } from "@/components/toolbarButton";
import { setPostListView } from "@/lib/userSettingsActions";

type View = "list" | "card";

// 文字を減らすためアイコンだけにしている。名前はマウスを乗せたとき(title)と読み上げで伝える
const VIEWS: { value: View; label: string; icon: IconSvgElement }[] = [
  { value: "list", label: "リスト", icon: ListViewIcon },
  { value: "card", label: "カード", icon: GridViewIcon },
];

/**
 * 投稿一覧の表示方法(リスト/カード)の切り替えボタン。
 * グループページの投稿一覧と、アカウントのポップアップの両方で使う。
 * 押したボタンの value がサーバーに送られ、アカウントの設定として保存される。
 */
export default function PostListViewToggle({ view }: { view: View }) {
  return (
    <form action={setPostListView} className="flex gap-1" aria-label="表示方法">
      {VIEWS.map((v) => (
        <Button
          key={v.value}
          type="submit"
          name="view"
          value={v.value}
          size="icon"
          variant="ghost"
          className={toolbarButtonClass(v.value === view)}
          aria-pressed={v.value === view}
          aria-label={v.label}
          title={v.label}
        >
          <HugeiconsIcon icon={v.icon} />
        </Button>
      ))}
    </form>
  );
}
