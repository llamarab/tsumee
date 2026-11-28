"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];

/** "2026-11-28" → { year: 2026, month: 11, day: 28 } */
function parseKey(key: string) {
  const [year, month, day] = key.split("-").map(Number);
  return { year, month, day };
}

function toKey(year: number, month: number, day: number) {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/**
 * ある月のカレンダーに並べる日付(前後の月の日も含めて、日曜始まりで1週ずつ)。
 * 日付の計算は UTC で行い、端末のタイムゾーンでずれないようにしている
 */
function buildMonth(year: number, month: number) {
  const first = new Date(Date.UTC(year, month - 1, 1));
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const weeks = Math.ceil((first.getUTCDay() + daysInMonth) / 7);
  return Array.from({ length: weeks * 7 }, (_, i) => {
    const date = new Date(Date.UTC(year, month - 1, 1 - first.getUTCDay() + i));
    return {
      key: toKey(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate()),
      day: date.getUTCDate(),
      weekday: date.getUTCDay(),
      inMonth: date.getUTCMonth() === month - 1,
    };
  });
}

/**
 * 日付を選ぶパネル。上に月・年の切り替え、真ん中に1か月分の日付、下に「決定」ボタンを置く。
 * 日付を押すと選んだ状態になり(橙の文字+下線)、「決定」で onConfirm に渡す。
 * 日曜は橙、前後の月の日は薄い色で出す。
 * 全体に、文字は真っ黒・太字にせず、橙も少し薄めて、淡い印象にしている。
 */
export default function DatePickerPanel({
  value,
  onConfirm,
}: {
  /** 最初に選んでおく日("2026-11-28") */
  value: string;
  onConfirm: (dateKey: string) => void;
}) {
  const initial = parseKey(value);
  const [selected, setSelected] = useState(value);
  // 表示している月(選んだ日とは別に、月・年の切り替えで動かせる)
  const [view, setView] = useState({ year: initial.year, month: initial.month });

  const thisYear = new Date().getFullYear();
  // 年は10年前から来年まで(それより前の日を選んでいるときは、その年から)
  const firstYear = Math.min(thisYear - 10, initial.year);
  const years = Array.from({ length: thisYear + 1 - firstYear + 1 }, (_, i) => firstYear + i);

  const days = buildMonth(view.year, view.month);

  return (
    <div className="grid gap-4">
      <h2 className="m-0 text-lg font-semibold text-foreground/80">日付を選ぶ</h2>

      <div className="flex gap-2">
        <SelectBox
          label="月"
          value={view.month}
          options={Array.from({ length: 12 }, (_, i) => ({ value: i + 1, label: `${i + 1}月` }))}
          onChange={(month) => setView((v) => ({ ...v, month }))}
        />
        <SelectBox
          label="年"
          value={view.year}
          options={years.map((y) => ({ value: y, label: `${y}年` }))}
          onChange={(year) => setView((v) => ({ ...v, year }))}
        />
      </div>

      <div className="grid grid-cols-7 gap-y-1 text-center">
        {WEEKDAYS.map((w, i) => (
          <span
            key={w}
            className={cn("pb-1 text-xs font-medium", i === 0 ? "text-primary/70" : "text-muted-foreground")}
          >
            {w}
          </span>
        ))}
        {days.map((d) => {
          const isSelected = d.key === selected;
          return (
            <button
              key={d.key}
              type="button"
              onClick={() => {
                setSelected(d.key);
                // 前後の月の日を押したときは、その月に切り替える
                if (!d.inMonth) setView(parseKey(d.key));
              }}
              aria-pressed={isSelected}
              aria-label={d.key}
              className={cn(
                "relative mx-auto flex size-9 items-center justify-center rounded-md text-sm font-medium tabular-nums outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/50",
                !d.inMonth
                  ? "text-muted-foreground/40"
                  : isSelected
                    ? "text-primary"
                    : d.weekday === 0
                      ? "text-primary/70"
                      : "text-foreground/70"
              )}
            >
              {String(d.day).padStart(2, "0")}
              {/* 選んだ日は、数字の下に橙の線を引く */}
              {isSelected && (
                <span className="absolute bottom-1 left-1/2 h-0.5 w-5 -translate-x-1/2 rounded-full bg-primary/60" />
              )}
            </button>
          );
        })}
      </div>

      <Button
        type="button"
        onClick={() => onConfirm(selected)}
        className="mx-auto h-10 w-40 rounded-lg bg-primary/80 font-semibold shadow-md shadow-primary/15 hover:bg-primary/90"
      >
        決定
      </Button>
    </div>
  );
}

/*
  月・年のプルダウン。ブラウザ標準の select は開いたときの一覧の見た目を変えられないので、
  メニュー部品で作り、カレンダーと同じ淡い見た目(角丸・薄い文字・選んでいるものは橙)にそろえている
*/
function SelectBox({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: number;
  options: { value: number; label: string }[];
  onChange: (value: number) => void;
}) {
  const current = options.find((o) => o.value === value);
  return (
    // modal={false}: カレンダーのパネルの中で開くので、外側の操作を止めないようにする
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={label}
          className="flex h-10 items-center gap-3 rounded-lg bg-muted/70 pr-3.5 pl-4 text-sm font-medium text-foreground/75 outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          {current?.label}
          {/* ▼ */}
          <span
            aria-hidden="true"
            className="border-x-[5px] border-t-[6px] border-x-transparent border-t-foreground/40"
          />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="max-h-60 rounded-xl p-1.5 shadow-lg ring-foreground/5"
      >
        <DropdownMenuRadioGroup
          value={String(value)}
          onValueChange={(v) => onChange(Number(v))}
        >
          {options.map((o) => (
            <DropdownMenuRadioItem
              key={o.value}
              value={String(o.value)}
              // 開いたとき、選んでいるものが見える位置までスクロールする(年の一覧が長いため)
              ref={o.value === value ? (el) => el?.scrollIntoView({ block: "nearest" }) : undefined}
              className="rounded-md py-2 pl-3 text-sm text-foreground/70 focus:bg-accent focus:text-foreground/80 data-[state=checked]:text-primary"
            >
              {o.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
