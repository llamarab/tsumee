import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

/**
 * 投稿一覧を「1日ずつ」表示するための日付まわりの処理。
 * 日付はすべて日本時間で数え、URL では "2026-11-28" の形で受け渡す。
 */

const TIME_ZONE = "Asia/Tokyo";

/** 日時を、日本時間の "YYYY-MM-DD" にする */
export function toDateKey(date: Date): string {
  // sv-SE の書式はちょうど "YYYY-MM-DD" になる
  return date.toLocaleDateString("sv-SE", { timeZone: TIME_ZONE });
}

/** URL の ?date= を確かめ、正しい日付ならそのまま、そうでなければ null を返す */
export function parseDateKey(value: string | string[] | undefined): string | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }
  // 2026-02-31 のような、ありえない日付をはじく
  const start = startOfDay(value);
  return !Number.isNaN(start.getTime()) && toDateKey(start) === value ? value : null;
}

/** 日本時間でその日の 0時 */
function startOfDay(dateKey: string): Date {
  return new Date(`${dateKey}T00:00:00+09:00`);
}

/** 画面に出す日付("2026/11/28 (土)") */
export function formatDateLabel(dateKey: string): string {
  return startOfDay(dateKey).toLocaleDateString("ja-JP", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
  });
}

/**
 * 指定した日の投稿(投稿者つき)と、その前後で投稿がある日を取り出す。
 * 「‹」「›」は1日ずつではなく、投稿がある日まで飛ぶ(投稿のない日を何度も押さなくて済むように)
 */
export async function findPostsOfDay(where: Prisma.PostWhereInput, dateKey: string) {
  const start = startOfDay(dateKey);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);

  const [posts, prev, next] = await Promise.all([
    prisma.post.findMany({
      where: { AND: [where, { createdAt: { gte: start, lt: end } }] },
      orderBy: { createdAt: "desc" },
      include: { author: true },
    }),
    prisma.post.findFirst({
      where: { AND: [where, { createdAt: { lt: start } }] },
      orderBy: { createdAt: "desc" },
      select: { createdAt: true },
    }),
    prisma.post.findFirst({
      where: { AND: [where, { createdAt: { gte: end } }] },
      orderBy: { createdAt: "asc" },
      select: { createdAt: true },
    }),
  ]);

  return {
    posts,
    prevDate: prev ? toDateKey(prev.createdAt) : null,
    nextDate: next ? toDateKey(next.createdAt) : null,
  };
}
