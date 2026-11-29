/**
 * 投稿一覧を「1日ずつ」「1か月ずつ」表示するための日付の処理(DB は使わない)。
 * 日付はすべて日本時間で数え、URL では "2026-11-28"(日)、"2026-11"(月)の形で受け渡す。
 * API(期間で投稿を探す)と web(表示する文字やリンクを作る)の両方で使う
 */

const TIME_ZONE = "Asia/Tokyo";
const DAY_MS = 24 * 60 * 60 * 1000;

/** 日時を、日本時間の "YYYY-MM-DD" にする */
export function toDateKey(date: Date): string {
  // sv-SE の書式はちょうど "YYYY-MM-DD" になる
  return date.toLocaleDateString("sv-SE", { timeZone: TIME_ZONE });
}

/** 日時を、日本時間の "YYYY-MM" にする */
export function toMonthKey(date: Date): string {
  return toDateKey(date).slice(0, 7);
}

/** 日本時間でその日の 0時 */
function startOfDay(dateKey: string): Date {
  return new Date(`${dateKey}T00:00:00+09:00`);
}

/** URL の ?date= を確かめ、正しい日付ならそのまま、そうでなければ null を返す */
export function parseDateKey(value: unknown): string | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }
  // 2026-02-31 のような、ありえない日付をはじく
  const start = startOfDay(value);
  return !Number.isNaN(start.getTime()) && toDateKey(start) === value ? value : null;
}

/** URL の ?month= を確かめ、正しい月("2026-11")ならそのまま、そうでなければ null を返す */
export function parseMonthKey(value: unknown): string | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}$/.test(value)) {
    return null;
  }
  const month = Number(value.slice(5));
  return month >= 1 && month <= 12 ? value : null;
}

/** 次の月("2026-12" → "2027-01") */
export function nextMonthKey(monthKey: string): string {
  const [year, month] = monthKey.split("-").map(Number);
  return month === 12 ? `${year + 1}-01` : `${year}-${String(month + 1).padStart(2, "0")}`;
}

/** その日の範囲(日本時間の 0時 〜 翌日の 0時) */
export function dayRange(dateKey: string): { start: Date; end: Date } {
  const start = startOfDay(dateKey);
  return { start, end: new Date(start.getTime() + DAY_MS) };
}

/** その月の範囲(日本時間の1日 0時 〜 翌月1日 0時) */
export function monthRange(monthKey: string): { start: Date; end: Date } {
  return {
    start: startOfDay(`${monthKey}-01`),
    end: startOfDay(`${nextMonthKey(monthKey)}-01`),
  };
}

/** 画面に出す日付("2026/11/28(土)") */
export function formatDateLabel(dateKey: string): string {
  return startOfDay(dateKey).toLocaleDateString("ja-JP", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
  });
}

/** 画面に出す月("2026年11月") */
export function formatMonthLabel(monthKey: string): string {
  const [year, month] = monthKey.split("-").map(Number);
  return `${year}年${month}月`;
}
