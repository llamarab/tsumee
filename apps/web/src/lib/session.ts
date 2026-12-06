import { cache } from "react";
import { api } from "@/lib/api";

export { SESSION_COOKIE_NAME } from "@/lib/constants";

// ログイン中のユーザー(API の GET /me が返す項目だけ)
export type CurrentUser = {
  id: bigint;
  username: string;
  email: string;
  postListView: "list" | "card";
  confirmPrivatePost: boolean;
  /** アイコンの写真の版(写真がなければ null) */
  avatar: string | null;
};

// 現在のリクエストの Cookie から、ログイン中のユーザーを取得する(API の GET /me)。
// 1回の表示でサイドバーやページなど何か所からも呼ばれるので、cache() で
// 1回のリクエストにつき API を呼ぶのは1回だけにする
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const res = await api("/me");
  if (res.status === 401) return null;
  if (!res.ok) {
    throw new Error(`ログイン中のユーザーを取得できませんでした(${res.status})`);
  }

  const data = (await res.json()) as Omit<CurrentUser, "id"> & { id: string };
  // API は id を文字列で返すので、DB の値(BigInt)と比べられるよう BigInt に戻す
  return { ...data, id: BigInt(data.id) };
});
