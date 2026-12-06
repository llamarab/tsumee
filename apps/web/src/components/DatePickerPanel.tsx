"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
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
 * 日付か月を選ぶパネル。上に年(と月)の切り替えと「月｜日」の切り替え、その下に日付か月を並べる。
 * - 日: 1か月分の日付。押すと onSelect("day", "2026-11-28")
 * - 月: 1月〜12月。押すと onSelect("month", "2026-11")
 * 押したらその場で渡す(決定ボタンは置かない)。今表示している日(月)は、橙の文字+下線で示す。
 * 日曜は橙、前後の月の日は薄い色で出す。
 * 全体に、文字は真っ黒・太字にせず、橙も少し薄めて、淡い印象にしている。
 */
export default function DatePickerPanel({
  kind,
  value,
  onSelect,
}: {
  /** 今の表示(日付ごとか月ごとか)。パネルもこちらで開く */
  kind: "day" | "month";
  /** 今表示している日("2026-11-28")か月("2026-11")。印を付ける */
  value: string;
  onSelect: (kind: "day" | "month", key: string) => void;
}) {
  const initial = parseKey(kind === "day" ? value : `${value}-01`);
  // パネルで出しているもの(「月｜日」で切り替える)
  const [mode, setMode] = useState(kind);
  // 表示している年・月(選んだ日とは別に、年・月の切り替えで動かせる)
  const [view, setView] = useState({ year: initial.year, month: initial.month });

  const thisYear = new Date().getFullYear();
  // 年は10年前から来年まで(それより前の日を選んでいるときは、その年から)
  const firstYear = Math.min(thisYear - 10, initial.year);
  const years = Array.from({ length: thisYear + 1 - firstYear + 1 }, (_, i) => firstYear + i);

  return (
    // 「月｜日」を切り替えても幅が変わらないよう、最小の幅をそろえておく
    <div className="grid min-w-68 gap-4">
      <div className="flex items-center gap-2">
        {/* 日を選ぶときだけ、月のプルダウンも出す(月を選ぶときは下に月が並ぶので要らない) */}
        {mode === "day" && (
          <SelectBox
            label="月"
            value={view.month}
            options={Array.from({ length: 12 }, (_, i) => ({ value: i + 1, label: `${i + 1}月` }))}
            onChange={(month) => setView((v) => ({ ...v, month }))}
          />
        )}
        <SelectBox
          label="年"
          value={view.year}
          options={years.map((y) => ({ value: y, label: `${y}年` }))}
          onChange={(year) => setView((v) => ({ ...v, year }))}
        />
        <ModeSwitch mode={mode} onChange={setMode} />
      </div>

      {mode === "day" ? (
        <DayGrid
          year={view.year}
          month={view.month}
          selected={kind === "day" ? value : null}
          onSelect={(key) => onSelect("day", key)}
        />
      ) : (
        <MonthGrid
          year={view.year}
          selected={kind === "month" ? value : null}
          onSelect={(key) => onSelect("month", key)}
        />
      )}
    </div>
  );
}

// 選んだ日・月の印(文字の下の橙の線)
function SelectedMark() {
  return (
    <span className="absolute bottom-1 left-1/2 h-0.5 w-5 -translate-x-1/2 rounded-full bg-primary/60" />
  );
}

/*
  「月｜日」の切り替え。プルダウンと同じ薄い灰色の台の上に、小さなボタンを2つ並べ、
  選んでいる方だけ白く浮かせて橙の文字にする
*/
function ModeSwitch({
  mode,
  onChange,
}: {
  mode: "day" | "month";
  onChange: (mode: "day" | "month") => void;
}) {
  const options = [
    { value: "month", label: "月" },
    { value: "day", label: "日" },
  ] as const;
  return (
    <div
      role="group"
      aria-label="月で選ぶか日で選ぶか"
      className="ml-auto flex h-10 items-center gap-0.5 rounded-full bg-muted/70 p-1"
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          aria-pressed={mode === o.value}
          className={cn(
            // 一覧の上のボタンと同じく、丸い形で、押すとポンと弾む
            "h-8 rounded-full px-2.5 text-sm font-medium outline-none [transition:scale_300ms_cubic-bezier(0.34,1.56,0.64,1),background-color_150ms_ease-out,color_150ms_ease-out,box-shadow_150ms_ease-out] focus-visible:ring-2 focus-visible:ring-ring/50 active:scale-85 active:[transition-duration:75ms] motion-reduce:transition-none motion-reduce:active:scale-100",
            mode === o.value
              ? "bg-card text-primary shadow-sm"
              : "text-foreground/60 hover:text-foreground/80 hover-frame:ring-1 hover-frame:ring-hover-border hover-frame:ring-inset",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

// 1か月分の日付(日曜始まり、前後の月の日も含む)
function DayGrid({
  year,
  month,
  selected,
  onSelect,
}: {
  year: number;
  month: number;
  selected: string | null;
  onSelect: (dateKey: string) => void;
}) {
  return (
    <div className="grid grid-cols-7 gap-y-1 text-center">
      {WEEKDAYS.map((w, i) => (
        <span
          key={w}
          className={cn(
            "pb-1 text-xs font-medium",
            i === 0 ? "text-primary/70" : "text-muted-foreground",
          )}
        >
          {w}
        </span>
      ))}
      {buildMonth(year, month).map((d) => {
        const isSelected = d.key === selected;
        return (
          <button
            key={d.key}
            type="button"
            // 前後の月の日も、押せばそのままその日を選ぶ
            onClick={() => onSelect(d.key)}
            aria-pressed={isSelected}
            aria-label={d.key}
            className={cn(
              "relative mx-auto flex size-9 items-center justify-center rounded-md text-sm font-medium tabular-nums transition-colors outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/50 hover-frame:ring-1 hover-frame:ring-hover-border hover-frame:ring-inset",
              !d.inMonth
                ? "text-muted-foreground/40"
                : isSelected
                  ? "text-primary"
                  : d.weekday === 0
                    ? "text-primary/70"
                    : "text-foreground/70",
            )}
          >
            {String(d.day).padStart(2, "0")}
            {isSelected && <SelectedMark />}
          </button>
        );
      })}
    </div>
  );
}

// 1月〜12月(4列×3行)
function MonthGrid({
  year,
  selected,
  onSelect,
}: {
  year: number;
  selected: string | null;
  onSelect: (monthKey: string) => void;
}) {
  return (
    <div className="grid grid-cols-4 gap-1">
      {Array.from({ length: 12 }, (_, i) => i + 1).map((month) => {
        const key = `${year}-${String(month).padStart(2, "0")}`;
        const isSelected = key === selected;
        return (
          <button
            key={month}
            type="button"
            onClick={() => onSelect(key)}
            aria-pressed={isSelected}
            className={cn(
              "relative flex h-11 items-center justify-center rounded-md text-sm font-medium tabular-nums transition-colors outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/50 hover-frame:ring-1 hover-frame:ring-hover-border hover-frame:ring-inset",
              isSelected ? "text-primary" : "text-foreground/70",
            )}
          >
            {month}月{isSelected && <SelectedMark />}
          </button>
        );
      })}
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
          className="flex h-10 items-center gap-3 rounded-lg bg-muted/70 pr-3.5 pl-4 text-sm font-medium text-foreground/75 transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50 hover-frame:ring-1 hover-frame:ring-hover-border hover-frame:ring-inset"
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
        <DropdownMenuRadioGroup value={String(value)} onValueChange={(v) => onChange(Number(v))}>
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
