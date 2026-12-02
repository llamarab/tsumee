"use client";

import { useCallback, useMemo, useState, useSyncExternalStore } from "react";

// localStorage(ブラウザの中に値を保存する仕組み)を、useState のように使うためのカスタムフック。
//
//   const [draft, setDraft, removeDraft] = useLocalStorage("key", { title: "" });
//
// - 値は JSON にして保存する(localStorage には文字列しか入らないため)
// - サーバーで描くとき(localStorage が無い)は初期値を返し、ブラウザに来てから保存してある値に切り替わる。
//   この切り替えは useSyncExternalStore が面倒を見るので、「サーバーとブラウザで中身が違う」エラーにならない
// - 同じタブの別の場所や、別のタブで書き換えたときも、新しい値で描き直される

// 同じタブの中で書き換えたことを知らせる相手(storage イベントは、別のタブにしか届かないため)
const listeners = new Set<() => void>();

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

function notify() {
  for (const listener of listeners) listener();
}

export function useLocalStorage<T>(key: string, initialValue: T) {
  // 保存してある文字列(無ければ null)。文字列のまま比べるので、中身が同じなら描き直さない
  const raw = useSyncExternalStore(
    subscribe,
    () => window.localStorage.getItem(key),
    () => null,
  );

  // 初期値は最初に渡されたものを使う(呼ぶたびに新しいオブジェクトが渡されても、値が変わらないように)
  const [initial] = useState(initialValue);
  const value = useMemo<T>(() => {
    if (raw === null) return initial;
    try {
      return JSON.parse(raw) as T;
    } catch {
      // 壊れた値が入っていたら、初期値として扱う
      return initial;
    }
  }, [raw, initial]);

  const setValue = useCallback(
    (next: T) => {
      try {
        window.localStorage.setItem(key, JSON.stringify(next));
      } catch {
        // 容量オーバーやプライベートモードなどで保存できないときは、あきらめる(画面は今のまま使える)
      }
      notify();
    },
    [key],
  );

  const removeValue = useCallback(() => {
    window.localStorage.removeItem(key);
    notify();
  }, [key]);

  return [value, setValue, removeValue] as const;
}

const noopSubscribe = () => () => {};

/**
 * ブラウザで描いているか(サーバーで描いたもの=最初の HTML のときは false、ブラウザに来てからは true)。
 * localStorage の値を読み込んだあとに、何かをやり直したいときに使う
 */
export function useIsClient() {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}
