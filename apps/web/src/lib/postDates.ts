import { api } from "@/lib/api";
import {
  formatDateLabel,
  formatMonthLabel,
  parseDateKey,
  parseMonthKey,
  toDateKey,
} from "@noname/shared/postDates";

/**
 * 投稿一覧の表示のしかた(すべて・日付ごと・月ごと)を決めて、API から投稿を取り出す。
 * 投稿を期間で探すのは API(GET /posts?author=me、GET /groups/:id/posts)の役目で、
 * ここでは「‹ 日付 ›」の文字やリンクを作る。日付の計算は packages/shared/postDates にある
 */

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

/** 一覧に並べる投稿(API が返すもの。createdAt は Date に戻している) */
export type PostListItem = {
  uuid: string;
  title: string;
  authorId: string;
  authorName: string;
  /** 書いた人のアイコンの写真の版(写真がなければ null) */
  authorAvatar: string | null;
  createdAt: Date;
};

/** API が返す投稿一覧(1ページ分)。ブラウザで続きを読むとき(PostItems)にも使う */
export type ApiPostList = {
  posts: (Omit<PostListItem, "createdAt"> & { createdAt: string })[];
  prev: string | null;
  next: string | null;
  /** 続きがあれば、次に ?cursor= に渡す値。続きが無ければ null */
  nextCursor: string | null;
};

/**
 * 「もっと見る」で続きを読むための情報。
 * apiPath は、最初の20件を取ったのと同じ API のパス(期間や検索の条件付き)。これに ?cursor= を足して続きを取る
 */
export type PostListMore = { apiPath: string; nextCursor: string | null };

/**
 * URL(?date= / ?month=)から表示のしかたを決め、投稿を取り出す。グループページと投稿一覧ページで使う。
 * - ?month=2026-11 … 月ごと
 * - ?date=2026-11-28 … 日付ごと
 * - ?date=all … すべて
 * - どれも無いとき … defaultMode(グループは今日の日付ごと、投稿一覧はすべて)
 *
 * 見る権限がない(API が 404 を返した)ときは null を返す
 */
export async function loadPostPeriod({
  apiPath,
  basePath,
  searchParams,
  defaultMode,
}: {
  /** 投稿一覧を返す API("/posts?author=me" や "/groups/3/posts") */
  apiPath: string;
  basePath: string;
  searchParams: { [key: string]: string | string[] | undefined };
  defaultMode: "all" | "day";
}): Promise<{ posts: PostListItem[]; period: PostPeriod; more: PostListMore } | null> {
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
  const dayKey = dateKey ?? today;

  // API には、表示する期間をはっきり渡す(すべてのときは何も付けない)
  const query = mode === "month" ? `month=${monthKey}` : mode === "day" ? `date=${dayKey}` : "";
  const separator = apiPath.includes("?") ? "&" : "?";
  const listApiPath = query ? `${apiPath}${separator}${query}` : apiPath;
  const res = await api(listApiPath);
  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(`投稿一覧を取得できませんでした(${res.status})`);
  }
  const data = (await res.json()) as ApiPostList;
  const posts = data.posts.map((post) => ({ ...post, createdAt: new Date(post.createdAt) }));
  const more: PostListMore = { apiPath: listApiPath, nextCursor: data.nextCursor };

  const hrefs = {
    all: defaultMode === "all" ? basePath : `${basePath}?date=all`,
    day: `${basePath}?date=${today}`,
  };

  if (mode === "month" && monthKey) {
    return {
      posts,
      more,
      period: {
        mode,
        hrefs,
        nav: {
          kind: "month",
          value: monthKey,
          label: formatMonthLabel(monthKey),
          prevHref: data.prev && `${basePath}?month=${data.prev}`,
          nextHref: data.next && `${basePath}?month=${data.next}`,
          basePath,
        },
      },
    };
  }

  if (mode === "day") {
    return {
      posts,
      more,
      period: {
        mode,
        hrefs,
        nav: {
          kind: "day",
          value: dayKey,
          label: formatDateLabel(dayKey),
          prevHref: data.prev && `${basePath}?date=${data.prev}`,
          nextHref: data.next && `${basePath}?date=${data.next}`,
          basePath,
        },
      },
    };
  }

  return { posts, more, period: { mode, hrefs, nav: null } };
}

/**
 * 今表示している一覧の URL(例: "/groups/3?date=2026-12-01")。
 * 記事へのリンクに ?from= で付けて、記事を削除したあとにこの一覧へ戻すのに使う
 */
export function periodHref(period: PostPeriod): string {
  const { mode, nav, hrefs } = period;
  if (mode === "all" || !nav) return hrefs.all;
  return `${nav.basePath}?${nav.kind === "day" ? "date" : "month"}=${nav.value}`;
}
