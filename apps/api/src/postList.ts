import { prisma, type Prisma } from "@noname/db";
import {
  dayRange,
  monthRange,
  parseDateKey,
  parseMonthKey,
  toDateKey,
  toMonthKey,
} from "@noname/shared/postDates";

// 投稿一覧(自分の投稿・グループの投稿)の取り出し方をまとめる。
// ?month=2026-11 なら月ごと、?date=2026-11-28 なら日付ごと、どちらも無ければすべて。
// どれも、新しい順に limit 件ずつ返す(ページ分け)。続きは ?cursor=最後の記事の uuid で取る

export type PostListItem = {
  uuid: string;
  title: string;
  authorName: string;
  createdAt: string;
};

export type PostListResult = {
  posts: PostListItem[];
  // 前後で投稿がある日("2026-11-27")か月("2026-10")。「‹」「›」は投稿がある日(月)まで飛ぶ
  prev: string | null;
  next: string | null;
  // 続きがあれば、次に ?cursor= に渡す値(今回の最後の記事の uuid)。続きが無ければ null
  nextCursor: string | null;
};

/** ページ分け。cursor の記事の続きから limit 件(cursor が無ければ最初から) */
export type PostPage = { cursor?: string; limit: number };

export async function listPosts(
  where: Prisma.PostWhereInput,
  query: { date?: string; month?: string },
  page: PostPage,
): Promise<PostListResult> {
  const monthKey = parseMonthKey(query.month);
  const dateKey = parseDateKey(query.date);

  // すべて
  if (!monthKey && !dateKey) {
    const { posts, nextCursor } = await findPosts(where, page);
    return { posts, prev: null, next: null, nextCursor };
  }

  const { start, end } = monthKey ? monthRange(monthKey) : dayRange(dateKey!);
  const toKey = monthKey ? toMonthKey : toDateKey;

  const [{ posts, nextCursor }, prev, next] = await Promise.all([
    findPosts({ AND: [where, { createdAt: { gte: start, lt: end } }] }, page),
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
    prev: prev ? toKey(prev.createdAt) : null,
    next: next ? toKey(next.createdAt) : null,
    nextCursor,
  };
}

/**
 * 新しい順に limit 件を取り出す。並び順は「作った日時の新しい順 → 同じ日時なら id の大きい順」。
 * 日時だけだと、同じ日時の記事があったときに順番が決まらず、ページの境目で抜けたり重なったりするため。
 *
 * cursor(記事の uuid)があれば、その記事より後ろ(古い方)だけを取る。
 * 「何件飛ばすか(?page=)」ではなく「どの記事の続きか」で決めるので、
 * 読んでいる途中に新しい記事が増えても、同じ記事が2回出たり抜けたりしない
 */
async function findPosts(
  where: Prisma.PostWhereInput,
  { cursor, limit }: PostPage,
): Promise<{ posts: PostListItem[]; nextCursor: string | null }> {
  let afterCursor: Prisma.PostWhereInput = {};
  if (cursor) {
    const last = await prisma.post.findUnique({
      where: { uuid: cursor },
      select: { id: true, createdAt: true },
    });
    // 続きの目印の記事が無い(消された・おかしな値)ときは、続きは無いことにする
    if (!last) return { posts: [], nextCursor: null };
    afterCursor = {
      OR: [
        { createdAt: { lt: last.createdAt } },
        { createdAt: last.createdAt, id: { lt: last.id } },
      ],
    };
  }

  // 1件多く取り出して、続きがあるかを確かめる(多かった1件は返さない)
  const rows = await prisma.post.findMany({
    where: { AND: [where, afterCursor] },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: limit + 1,
    include: { author: { select: { username: true } } },
  });
  const hasMore = rows.length > limit;
  const posts = rows.slice(0, limit);

  return {
    posts: posts.map((post) => ({
      uuid: post.uuid,
      title: post.title,
      authorName: post.author.username,
      createdAt: post.createdAt.toISOString(),
    })),
    nextCursor: hasMore ? posts[posts.length - 1].uuid : null,
  };
}
