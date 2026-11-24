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
    <label className="relative inline-flex items-center px-4 py-2 rounded-full border cursor-pointer select-none transition-colors has-[[data-state=checked]]:bg-primary has-[[data-state=checked]]:text-primary-foreground has-[[data-state=checked]]:border-primary">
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
