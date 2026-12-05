"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { HugeiconsIcon } from "@hugeicons/react";
import { Search01Icon } from "@hugeicons/core-free-icons";
import { LIMITS } from "@noname/shared/limits";
import { Button } from "@/components/ui/button";
import { toolbarButtonClass } from "@/components/toolbarButton";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useDebouncedCallback } from "@/hooks/useDebouncedCallback";

/** 入力が止まってから、この時間(ミリ秒)たったら検索する */
const SEARCH_DELAY = 300;

/**
 * 投稿の検索(投稿一覧ページ /posts と、グループページで使う)。
 * 一覧の上の左端に置く。ふだんは虫眼鏡のボタンだけを出し、押すとその右に検索欄が伸びて出てくる(幅を0から広げるアニメーション)。
 * もう一度押すと、検索をやめて縮んで閉じる。
 * 検索中(URL に ?q= がある)なら、最初から検索欄を出しておく。
 * 1文字ごとに検索せず、入力が止まってから(Debounce)URL を ?q=… に変える。
 * URL が変わるとページがサーバーで読み直され、一致する投稿だけが並ぶ。
 * URL に入れておくので、再読み込みや「戻る」をしても検索した状態が残る
 */
export default function PostSearchBox({ basePath, query }: { basePath: string; query: string }) {
  const router = useRouter();
  const [text, setText] = useState(query);
  // 検索欄を出しているか
  const [open, setOpen] = useState(query !== "");
  const inputRef = useRef<HTMLInputElement>(null);

  // URL の ?q= が、ここで入力したのとは別の理由で変わったとき(日付の切り替えで検索が外れた、「戻る」など)は、
  // 入力欄もそれに合わせる(描画中に前の値と比べて直す、React のおすすめの書き方)
  const [prevQuery, setPrevQuery] = useState(query);
  if (query !== prevQuery) {
    setPrevQuery(query);
    if (query !== text.trim()) setText(query);
    if (query) setOpen(true);
  }

  // 検索中にほかのページへ移ったときは、あとから検索ページに戻されないよう、待っている分を取り消す
  const search = useDebouncedCallback(
    (value: string) => {
      const q = value.trim();
      // 履歴を1文字ごとに増やさないよう replace にする。スクロール位置もそのまま
      router.replace(q ? `${basePath}?q=${encodeURIComponent(q)}` : basePath, { scroll: false });
    },
    SEARCH_DELAY,
    { onLeave: "cancel" },
  );

  // 開いたら、すぐ入力できるようにする(入力欄はアニメーションのため、閉じている間も消さずに置いてある)
  const [prevOpen, setPrevOpen] = useState(open);
  const [focusRequest, setFocusRequest] = useState(0);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) setFocusRequest((n) => n + 1);
  }
  useEffect(() => {
    if (focusRequest > 0) inputRef.current?.focus();
  }, [focusRequest]);

  // 検索欄を閉じる。検索していたら、それもやめる(全部の投稿に戻す)
  function close() {
    search.cancel();
    setOpen(false);
    setText("");
    if (query) router.replace(basePath, { scroll: false });
  }

  return (
    <div className="flex items-center gap-1">
      <Button
        type="button"
        size="icon"
        variant="ghost"
        className={toolbarButtonClass(open)}
        aria-pressed={open}
        aria-label={open ? "検索をやめる" : "検索"}
        title={open ? "検索をやめる" : "検索"}
        onClick={() => (open ? close() : setOpen(true))}
      >
        <HugeiconsIcon icon={Search01Icon} />
      </Button>
      {/*
        閉じている間は幅0・透明・見えない(invisible)にしておき、開くと幅を広げて右へヌルッと出す。
        invisible の間は、Tab で移ったり読み上げられたりもしない
      */}
      <Input
        ref={inputRef}
        type="search"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          search.run(e.target.value);
        }}
        onKeyDown={(e) => {
          // Esc で閉じる
          if (e.key === "Escape") {
            e.preventDefault();
            close();
          }
        }}
        maxLength={LIMITS.searchQuery}
        placeholder="検索"
        aria-label="投稿を検索"
        className={cn(
          "h-9 duration-300 ease-out motion-reduce:transition-none",
          // 開くときは、すぐ見える状態にする(入力欄に入れるように)。閉じるときは、縮み終わってから見えなくする
          open
            ? "visible w-40 opacity-100 transition-[width,opacity,padding] sm:w-48"
            : "invisible w-0 border-0 px-0 opacity-0 transition-[width,opacity,padding,visibility]",
        )}
      />
    </div>
  );
}
