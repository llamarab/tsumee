"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { toast } from "sonner";
import {
  FLASH_COOKIE_NAME,
  FLASH_EMOJI,
  FLASH_ERROR_KEYS,
  FLASH_INFO_KEYS,
  FLASH_MESSAGES,
  isFlashKey,
} from "@/lib/flashMessages";

/**
 * サーバーが Cookie に入れたフラッシュメッセージ(lib/flash.ts)を、トーストで1回だけ出す。
 * layout.tsx に1つだけ置く。画面には何も描かない。
 *
 * ページを移動するたび(pathname が変わるたび)に Cookie を見て、あれば出してすぐ消す。
 */
export default function FlashToast() {
  const pathname = usePathname();

  useEffect(() => {
    const key = readCookie(FLASH_COOKIE_NAME);
    if (!key) return;

    // 2回出ないよう、先に消す
    document.cookie = `${FLASH_COOKIE_NAME}=; Max-Age=0; path=/`;

    if (!isFlashKey(key)) return;
    const message = FLASH_MESSAGES[key];
    // id を付けておくと、同じトーストが重ねて出ない
    if (FLASH_INFO_KEYS.includes(key)) {
      toast.info(message, { id: key });
    } else if (FLASH_ERROR_KEYS.includes(key)) {
      toast.error(message, { id: key });
    } else {
      // 絵文字を決めてあるお知らせ(投稿・削除)は、アイコンの代わりに絵文字をポンと弾ませて出す
      const emoji = FLASH_EMOJI[key];
      toast.success(message, {
        id: key,
        icon: emoji && (
          <span aria-hidden="true" className="animate-pop-in text-base motion-reduce:animate-none">
            {emoji}
          </span>
        ),
      });
    }
  }, [pathname]);

  return null;
}

function readCookie(name: string): string | null {
  for (const part of document.cookie.split("; ")) {
    const [k, ...rest] = part.split("=");
    if (k === name) return decodeURIComponent(rest.join("="));
  }
  return null;
}
