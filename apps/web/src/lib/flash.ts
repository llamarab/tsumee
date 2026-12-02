import { cookies } from "next/headers";
import { FLASH_COOKIE_NAME, flashCookieOptions, type FlashKey } from "@/lib/flashMessages";

// サーバーアクションから、移動した先のページで出すメッセージ(フラッシュメッセージ)を予約する。
// redirect() の直前に呼ぶ。Cookie はサーバーアクションの中でしか付けられない
//
//   await setFlash("post-deleted");
//   redirect("/home");

export async function setFlash(key: FlashKey) {
  const cookieStore = await cookies();
  cookieStore.set(FLASH_COOKIE_NAME, key, flashCookieOptions);
}
