"use client";

import { useEffect, useMemo, useRef } from "react";

// Debounce(デバウンス): 呼ばれるたびにすぐ実行せず、「呼ばれなくなってから delay ミリ秒たったら」1回だけ実行する。
// 入力のたびに保存・検索するような所で、回数を減らすのに使う。
//
//   const save = useDebouncedCallback((text: string) => localStorage.setItem("k", text), 500);
//   <input onChange={(e) => save.run(e.target.value)} />   // 打ち終わって 0.5 秒後に1回だけ保存
//   save.cancel();  // 待っている分を取り消す
//   save.flush();   // 待っている分を今すぐ実行する
//
// 画面を離れるとき(コンポーネントが消えるとき・タブを閉じるとき)は、待っている分を実行してから終わる

export function useDebouncedCallback<Args extends unknown[]>(
  callback: (...args: Args) => void,
  delay: number,
) {
  // いつも最新の callback を呼ぶ(呼ぶ側が毎回新しい関数を渡してもよいように)
  const callbackRef = useRef(callback);
  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  // 予約中のタイマーと、待っている呼び出しの引数(無ければ null)。描画とは関係ない値なので ref に持つ
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingRef = useRef<Args | null>(null);

  const debounced = useMemo(() => {
    const flush = () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = null;
      const args = pendingRef.current;
      pendingRef.current = null;
      if (args) callbackRef.current(...args);
    };
    const cancel = () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = null;
      pendingRef.current = null;
    };
    const run = (...args: Args) => {
      pendingRef.current = args;
      // 前の予約を取り消して、delay ミリ秒後に予約し直す(呼ばれ続けている間は実行されない)
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(flush, delay);
    };
    return { run, cancel, flush };
  }, [delay]);

  // 画面を離れるときは、待っている分を実行してから終わる(打った最後の文字が消えないように)
  useEffect(() => {
    window.addEventListener("pagehide", debounced.flush);
    return () => {
      window.removeEventListener("pagehide", debounced.flush);
      debounced.flush();
    };
  }, [debounced]);

  return debounced;
}
