"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import DatePickerPanel from "@/components/DatePickerPanel";
import { cn } from "@/lib/utils";

/**
 * 投稿一覧を日付ごと・月ごとに表示するときの切り替え(‹ 2026/11/28(土) › / ‹ 2026年11月 ›)。
 * 「‹」「›」は前後の投稿がある日(月)へ移動し、真ん中を押すとカレンダーから好きな日(月)を選べる。
 * カレンダーの「月｜日」で、月ごとと日付ごとを切り替えられる。
 */
export default function PostPeriodNav({
  kind,
  value,
  label,
  prevHref,
  nextHref,
  basePath,
}: {
  kind: "day" | "month";
  /** 表示中の日("2026-11-28")か月("2026-11") */
  value: string;
  /** 画面に出す日付("2026/11/28(土)" / "2026年11月") */
  label: string;
  /** 前に投稿がある日(月)のリンク(無ければ null で、ボタンを押せなくする) */
  prevHref: string | null;
  nextHref: string | null;
  /** カレンダーで選んだ日(月)へ移動するときの URL(このあとに ?date= / ?month= を付ける) */
  basePath: string;
}) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const unit = kind === "day" ? "日" : "月";

  // 日付(月)が変わったら、新しい日付をその向きから少しスライドさせて出す
  // (後の日なら右から、前の日なら左から。"2026-11-28" は文字のまま比べて前後が分かる)
  const [shown, setShown] = useState({ value, from: null as "left" | "right" | null });
  if (shown.value !== value) {
    setShown({ value, from: value > shown.value ? "right" : "left" });
  }

  // カレンダーで選んだら、閉じてその日(月)へ移動する。月を選んだら月ごと、日を選んだら日付ごとになる
  function handleSelect(pickedKind: "day" | "month", picked: string) {
    setIsOpen(false);
    if (pickedKind !== kind || picked !== value) {
      router.push(`${basePath}?${pickedKind === "day" ? "date" : "month"}=${picked}`);
    }
  }

  return (
    <div className="flex items-center gap-1">
      <PeriodLink href={prevHref} label={`前の投稿がある${unit}`} icon={ArrowLeft01Icon} />

      {/* 表示中の日付(月)を押すとカレンダーが開き、カレンダーで選ぶとすぐその日(月)へ移動する */}
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            title={`カレンダーから${kind === "day" ? "日付" : "月"}を選ぶ`}
            // マウスを乗せても、テラコッタの枠は出さない(/posts の中でも)
            className="tabular-nums hover-frame:border-transparent"
          >
            <span
              key={value}
              className={cn(
                "motion-safe:animate-in motion-safe:duration-200 motion-safe:fade-in-0",
                shown.from === "right" && "motion-safe:slide-in-from-right-2",
                shown.from === "left" && "motion-safe:slide-in-from-left-2",
              )}
            >
              {label}
            </span>
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="center"
          className="w-auto rounded-2xl p-6 shadow-lg ring-foreground/5"
        >
          <DatePickerPanel kind={kind} value={value} onSelect={handleSelect} />
        </PopoverContent>
      </Popover>

      <PeriodLink href={nextHref} label={`次の投稿がある${unit}`} icon={ArrowRight01Icon} />
    </div>
  );
}

function PeriodLink({
  href,
  label,
  icon,
}: {
  href: string | null;
  label: string;
  icon: typeof ArrowLeft01Icon;
}) {
  // 移動先が無いときは押せないボタンにする(リンクには disabled が無いため)
  if (!href) {
    return (
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        className="hover-frame:border-transparent"
        disabled
        aria-label={label}
        title={label}
      >
        <HugeiconsIcon icon={icon} />
      </Button>
    );
  }
  return (
    <Button asChild variant="ghost" size="icon-sm" className="hover-frame:border-transparent">
      <Link href={href} aria-label={label} title={label}>
        <HugeiconsIcon icon={icon} />
      </Link>
    </Button>
  );
}
