"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { GridViewIcon, ListViewIcon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { usePostListView, type PostListViewMode } from "@/components/PostListView";
import { toolbarButtonClass } from "@/components/toolbarButton";
import { setPostListView } from "@/lib/userSettingsActions";

// 文字を減らすためアイコンだけにしている。名前はマウスを乗せたとき(title)と読み上げで伝える
const VIEWS: { value: PostListViewMode; label: string; icon: IconSvgElement }[] = [
  { value: "list", label: "リスト", icon: ListViewIcon },
  { value: "card", label: "カード", icon: GridViewIcon },
];

/**
 * 投稿一覧の表示方法(リスト/カード)の切り替えボタン。
 * 押したらすぐ表示を切り替え(サーバーの返事は待たない)、裏でアカウントの設定として保存する。
 * 保存に失敗したら、元の表示に戻してトーストで知らせる
 */
export default function PostListViewToggle() {
  const { view, setView } = usePostListView();
  const [, startTransition] = useTransition();

  function choose(next: PostListViewMode) {
    if (next === view) return;
    const before = view;
    setView(next);
    startTransition(async () => {
      const result = await setPostListView(next);
      if (!result.ok) {
        setView(before);
        toast.error("表示方法を保存できませんでした", { id: "post-list-view" });
      }
    });
  }

  return (
    <div role="group" className="flex gap-1" aria-label="表示方法">
      {VIEWS.map((v) => (
        <Button
          key={v.value}
          type="button"
          size="icon"
          variant="ghost"
          className={toolbarButtonClass(v.value === view)}
          aria-pressed={v.value === view}
          aria-label={v.label}
          title={v.label}
          onClick={() => choose(v.value)}
        >
          <HugeiconsIcon icon={v.icon} />
        </Button>
      ))}
    </div>
  );
}
