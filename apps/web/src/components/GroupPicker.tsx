"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import LauncherTile from "@/components/LauncherTile";

/**
 * 投稿先グループの選択。「投稿先」ボタンを押すと、参加しているグループが
 * ランチャーのようなタイルで並び、押すたびに選ぶ/外すが切り替わる(選んだものには ✓)。
 * 選んだグループは hidden input(name)としてフォームに送られる。
 */
export default function GroupPicker({
  name,
  groups,
  defaultSelected = [],
}: {
  name: string;
  groups: { id: string; name: string }[];
  /** 最初から選んでおくグループの id(エラーで戻ったときなど) */
  defaultSelected?: string[];
}) {
  const [selected, setSelected] = useState<string[]>(defaultSelected);

  function toggle(id: string) {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  // ボタンには選んだグループ名を出す(並びはグループ一覧の順)
  const selectedNames = groups.filter((g) => selected.includes(g.id)).map((g) => g.name);

  return (
    <>
      {selected.map((id) => (
        <input key={id} type="hidden" name={name} value={id} />
      ))}

      <Popover>
        <PopoverTrigger asChild>
          {/*
            ふだんは枠も背景も無く(ページと同じ)、アイコンと文字だけを出す。
            マウスを乗せたり開いたりしたときは、白い背景にして、押せることがわかるよう目立たせる
            (テラコッタの枠は出さない)
          */}
          <Button
            type="button"
            variant="ghost"
            className="h-8 max-w-full justify-start rounded-md bg-transparent px-2 font-normal hover:bg-card aria-expanded:bg-card hover-frame:border-transparent"
          >
            <GroupIcon />
            {/*
              選んでいなければ「投稿先」、選んだら「投稿先：家族・友だち」のように並べる。
              入りきらないほど多いときは、最後を「…」で省く。
              「投稿先：」とグループ名の間を空けすぎないよう、1つのまとまりにして並べる
            */}
            <span className="flex min-w-0">
              <span className="text-muted-foreground">
                投稿先{selectedNames.length > 0 && "："}
              </span>
              {selectedNames.length > 0 && (
                <span className="min-w-0 truncate">{selectedNames.join("・")}</span>
              )}
            </span>
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto max-w-[calc(100vw-2rem)] p-2">
          {/* グループが多いときは、パネルの中だけスクロールさせる */}
          <div className="grid max-h-80 grid-cols-3 gap-1 overflow-y-auto sm:grid-cols-4">
            {groups.map((g) => (
              <LauncherTile
                key={g.id}
                // グループには決まったアイコンが無いので、名前の1文字目を出す
                visual={<span className="text-base font-medium">{Array.from(g.name)[0]}</span>}
                label={g.name}
                selected={selected.includes(g.id)}
                onClick={() => toggle(g.id)}
              />
            ))}
          </div>
        </PopoverContent>
      </Popover>
    </>
  );
}

// 「投稿先」ボタンのアイコン(人が並んだ形)。
// Material Symbols の group(Apache License 2.0, https://github.com/google/material-design-icons)
function GroupIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M1 20v-2.8q0-.85.438-1.562T2.6 14.55q1.55-.775 3.15-1.162T9 13t3.25.388t3.15 1.162q.725.375 1.163 1.088T17 17.2V20zm18 0v-3q0-1.1-.612-2.113T16.65 13.15q1.275.15 2.4.513t2.1.887q.9.5 1.375 1.112T23 17v3zM6.175 10.825Q5 9.65 5 8t1.175-2.825T9 4t2.825 1.175T13 8t-1.175 2.825T9 12t-2.825-1.175m11.65 0Q16.65 12 15 12q-.275 0-.7-.062t-.7-.138q.675-.8 1.038-1.775T15 8t-.362-2.025T13.6 4.2q.35-.125.7-.163T15 4q1.65 0 2.825 1.175T19 8t-1.175 2.825" />
    </svg>
  );
}
