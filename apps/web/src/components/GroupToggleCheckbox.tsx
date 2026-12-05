"use client";

import { Checkbox } from "@/components/ui/checkbox";

export function GroupToggleCheckbox({
  name,
  value,
  label,
  defaultChecked,
}: {
  name: string;
  value: string;
  label: string;
  defaultChecked?: boolean;
}) {
  return (
    // 記事の入力欄(articleField)と同じく白い背景にし、白いポップアップの中でも見えるよう細い線で囲んでいる。
    // 選んだときは背景を一段濃くして細い線で囲む(太字にすると幅が変わって隣が動くので、太さは変えない)
    <label
      className={[
        "relative inline-flex h-8 cursor-pointer items-center rounded-md px-3 text-sm transition-colors select-none",
        "bg-card text-muted-foreground ring-1 ring-border ring-inset hover:bg-accent dark:bg-muted/40 hover-frame:ring-hover-border",
        "has-[[data-state=checked]]:bg-foreground/10 has-[[data-state=checked]]:text-foreground",
        "has-[[data-state=checked]]:ring-1 has-[[data-state=checked]]:ring-foreground/25 has-[[data-state=checked]]:ring-inset",
        // キーボードで選んでいるときは、ほかのボタンと同じ枠を出す
        "has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring/30",
      ].join(" ")}
    >
      {/*
        チェックボックス本体は見せず、ラベル全体をボタンのように使う。
        Checkbox 側の relative と size-4 が残ると、見えない箱が文字の左に場所を取って
        グループ名が右に寄るため、absolute と size-px で上書きしている
      */}
      <Checkbox
        name={name}
        value={value}
        className="sr-only absolute size-px"
        defaultChecked={defaultChecked}
      />
      {label}
    </label>
  );
}
