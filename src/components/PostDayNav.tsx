"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import DatePickerPanel from "@/components/DatePickerPanel";

/**
 * 投稿一覧を1日ずつ表示するときの、日付の切り替え(‹ 2026/11/28(土) ›)。
 * 「‹」「›」は前後の投稿がある日へ移動し、日付を押すとカレンダーから好きな日を選べる。
 */
export default function PostDayNav({
  dateKey,
  label,
  prevHref,
  nextHref,
  basePath,
}: {
  /** 表示中の日("2026-11-28") */
  dateKey: string;
  /** 画面に出す日付("2026/11/28(土)") */
  label: string;
  /** 前に投稿がある日のリンク(無ければ null で、ボタンを押せなくする) */
  prevHref: string | null;
  nextHref: string | null;
  /** カレンダーで選んだ日へ移動するときの URL(このあとに ?date= を付ける) */
  basePath: string;
}) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="flex items-center gap-1">
      <DayLink href={prevHref} label="前の投稿がある日" icon={ArrowLeft01Icon} />

      {/* 日付を押すと、カレンダーのパネルが開く。「決定」でその日へ移動する */}
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            title="カレンダーから日付を選ぶ"
            className="tabular-nums"
          >
            {label}
          </Button>
        </PopoverTrigger>
        <PopoverContent align="center" className="w-auto rounded-2xl p-6 shadow-lg ring-foreground/5">
          <DatePickerPanel
            value={dateKey}
            onConfirm={(picked) => {
              setIsOpen(false);
              if (picked !== dateKey) router.push(`${basePath}?date=${picked}`);
            }}
          />
        </PopoverContent>
      </Popover>

      <DayLink href={nextHref} label="次の投稿がある日" icon={ArrowRight01Icon} />
    </div>
  );
}

function DayLink({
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
      <Button type="button" variant="ghost" size="icon-sm" disabled aria-label={label} title={label}>
        <HugeiconsIcon icon={icon} />
      </Button>
    );
  }
  return (
    <Button asChild variant="ghost" size="icon-sm">
      <Link href={href} aria-label={label} title={label}>
        <HugeiconsIcon icon={icon} />
      </Link>
    </Button>
  );
}
