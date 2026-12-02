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
// ?month=2026-11 なら月ごと、?date=2026-11-28 なら日付ごと、どちらも無ければすべて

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
};

export async function listPosts(
  where: Prisma.PostWhereInput,
  query: { date?: string; month?: string },
): Promise<PostListResult> {
  const monthKey = parseMonthKey(query.month);
  const dateKey = parseDateKey(query.date);

  // すべて
  if (!monthKey && !dateKey) {
    const posts = await findPosts(where);
    return { posts, prev: null, next: null };
  }

  const { start, end } = monthKey ? monthRange(monthKey) : dayRange(dateKey!);
  const toKey = monthKey ? toMonthKey : toDateKey;

  const [posts, prev, next] = await Promise.all([
    findPosts({ AND: [where, { createdAt: { gte: start, lt: end } }] }),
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
  };
}

async function findPosts(where: Prisma.PostWhereInput): Promise<PostListItem[]> {
  const posts = await prisma.post.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: { author: { select: { username: true } } },
  });
  return posts.map((post) => ({
    uuid: post.uuid,
    title: post.title,
    authorName: post.author.username,
    createdAt: post.createdAt.toISOString(),
  }));
}
