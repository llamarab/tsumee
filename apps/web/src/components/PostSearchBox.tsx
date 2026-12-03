"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LIMITS } from "@noname/shared/limits";
import { Input } from "@/components/ui/input";
import { useDebouncedCallback } from "@/hooks/useDebouncedCallback";

/** 入力が止まってから、この時間(ミリ秒)たったら検索する */
const SEARCH_DELAY = 300;

/**
 * 投稿の検索欄(投稿一覧ページ /posts で使う)。
 * 1文字ごとに検索せず、入力が止まってから(Debounce)URL を ?q=… に変える。
 * URL が変わるとページがサーバーで読み直され、一致する投稿だけが並ぶ。
 * URL に入れておくので、再読み込みや「戻る」をしても検索した状態が残る
 */
export default function PostSearchBox({ basePath, query }: { basePath: string; query: string }) {
  const router = useRouter();
  const [text, setText] = useState(query);

  // URL の ?q= が、ここで入力したのとは別の理由で変わったとき(日付の切り替えで検索が外れた、「戻る」など)は、
  // 入力欄もそれに合わせる(描画中に前の値と比べて直す、React のおすすめの書き方)
  const [prevQuery, setPrevQuery] = useState(query);
  if (query !== prevQuery) {
    setPrevQuery(query);
    if (query !== text.trim()) setText(query);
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

  return (
    <Input
      type="search"
      value={text}
      onChange={(e) => {
        setText(e.target.value);
        search.run(e.target.value);
      }}
      maxLength={LIMITS.searchQuery}
      placeholder="検索"
      aria-label="投稿を検索"
      className="h-8 max-w-48"
    />
  );
}
