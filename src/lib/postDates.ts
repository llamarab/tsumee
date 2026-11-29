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

// ---- 月ごとの表示 ----

/** 日時を、日本時間の "YYYY-MM" にする */
export function toMonthKey(date: Date): string {
  return toDateKey(date).slice(0, 7);
}

/** URL の ?month= を確かめ、正しい月("2026-11")ならそのまま、そうでなければ null を返す */
export function parseMonthKey(value: string | string[] | undefined): string | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}$/.test(value)) {
    return null;
  }
  const month = Number(value.slice(5));
  return month >= 1 && month <= 12 ? value : null;
}

/** 日本時間でその月の1日 0時 */
function startOfMonth(monthKey: string): Date {
  return startOfDay(`${monthKey}-01`);
}

/** 次の月("2026-12" → "2027-01") */
function nextMonthKey(monthKey: string): string {
  const [year, month] = monthKey.split("-").map(Number);
  return month === 12 ? `${year + 1}-01` : `${year}-${String(month + 1).padStart(2, "0")}`;
}

/** 画面に出す月("2026年11月") */
export function formatMonthLabel(monthKey: string): string {
  const [year, month] = monthKey.split("-").map(Number);
  return `${year}年${month}月`;
}

/**
 * 指定した月の投稿(投稿者つき)と、その前後で投稿がある月を取り出す。
 * 日ごとと同じく、「‹」「›」は投稿がある月まで飛ぶ
 */
export async function findPostsOfMonth(where: Prisma.PostWhereInput, monthKey: string) {
  const start = startOfMonth(monthKey);
  const end = startOfMonth(nextMonthKey(monthKey));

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
    prevMonth: prev ? toMonthKey(prev.createdAt) : null,
    nextMonth: next ? toMonthKey(next.createdAt) : null,
  };
}

// ---- 表示のしかた(すべて・日付ごと・月ごと)をまとめて決める ----

export type PostPeriodMode = "all" | "day" | "month";

/** 投稿一覧(PostList)に渡す、表示のしかたと切り替えのリンク */
export type PostPeriod = {
  mode: PostPeriodMode;
  /** 日付ごと・月ごとのときの、真ん中の切り替え(‹ 日付 ›)に出すもの */
  nav: {
    kind: "day" | "month";
    /** 表示中の日("2026-11-28")か月("2026-11") */
    value: string;
    label: string;
    prevHref: string | null;
    nextHref: string | null;
    basePath: string;
  } | null;
  /** 📅ボタンで切り替えるときのリンク(all: すべてへ / day: 今日の日付ごとへ) */
  hrefs: { all: string; day: string };
};

/**
 * URL(?date= / ?month=)から表示のしかたを決め、投稿を取り出す。グループページと投稿一覧ページで使う。
 * - ?month=2026-11 … 月ごと
 * - ?date=2026-11-28 … 日付ごと
 * - ?date=all … すべて
 * - どれも無いとき … defaultMode(グループは今日の日付ごと、投稿一覧はすべて)
 */
export async function loadPostPeriod({
  where,
  basePath,
  searchParams,
  defaultMode,
}: {
  where: Prisma.PostWhereInput;
  basePath: string;
  searchParams: { [key: string]: string | string[] | undefined };
  defaultMode: "all" | "day";
}) {
  const today = toDateKey(new Date());
  const monthKey = parseMonthKey(searchParams.month);
  const dateKey = parseDateKey(searchParams.date);
  const mode: PostPeriodMode = monthKey
    ? "month"
    : dateKey
      ? "day"
      : searchParams.date === "all"
        ? "all"
        : defaultMode;

  const hrefs = {
    all: defaultMode === "all" ? basePath : `${basePath}?date=all`,
    day: `${basePath}?date=${today}`,
  };

  if (monthKey) {
    const m = await findPostsOfMonth(where, monthKey);
    return {
      posts: m.posts,
      period: {
        mode: "month",
        hrefs,
        nav: {
          kind: "month",
          value: monthKey,
          label: formatMonthLabel(monthKey),
          prevHref: m.prevMonth && `${basePath}?month=${m.prevMonth}`,
          nextHref: m.nextMonth && `${basePath}?month=${m.nextMonth}`,
          basePath,
        },
      } satisfies PostPeriod,
    };
  }

  if (mode === "day") {
    const dayKey = dateKey ?? today;
    const d = await findPostsOfDay(where, dayKey);
    return {
      posts: d.posts,
      period: {
        mode,
        hrefs,
        nav: {
          kind: "day",
          value: dayKey,
          label: formatDateLabel(dayKey),
          prevHref: d.prevDate && `${basePath}?date=${d.prevDate}`,
          nextHref: d.nextDate && `${basePath}?date=${d.nextDate}`,
          basePath,
        },
      } satisfies PostPeriod,
    };
  }

  const posts = await prisma.post.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: { author: true },
  });
  return { posts, period: { mode, hrefs, nav: null } satisfies PostPeriod };
}
