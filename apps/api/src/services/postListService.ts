import {
  dayRange,
  monthRange,
  parseDateKey,
  parseMonthKey,
  toDateKey,
  toMonthKey,
} from "@tsumee/shared/postDates";
import * as postRepository from "../repositories/postRepository";
import type { PostFilter } from "../repositories/postRepository";
import { avatarVersion } from "./avatarService";

// 投稿一覧(自分の投稿・グループの投稿)の取り出し方をまとめる。
// ?month=2026-11 なら月ごと、?date=2026-11-28 なら日付ごと、どちらも無ければすべて。
// どれも、新しい順に limit 件ずつ返す(ページ分け)。続きは ?cursor=最後の記事の uuid で取る

export type PostListItem = {
  uuid: string;
  title: string;
  authorId: string;
  authorName: string;
  /** 書いた人のアイコンの写真の版(写真がなければ null) */
  authorAvatar: string | null;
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
  filter: PostFilter,
  query: { date?: string; month?: string },
  page: PostPage,
): Promise<PostListResult> {
  const monthKey = parseMonthKey(query.month);
  const dateKey = parseDateKey(query.date);

  // すべて
  if (!monthKey && !dateKey) {
    const { posts, nextCursor } = await findPosts(filter, undefined, page);
    return { posts, prev: null, next: null, nextCursor };
  }

  const range = monthKey ? monthRange(monthKey) : dayRange(dateKey!);
  const toKey = monthKey ? toMonthKey : toDateKey;

  const [{ posts, nextCursor }, prev, next] = await Promise.all([
    findPosts(filter, range, page),
    postRepository.findLatestCreatedAtBefore(filter, range.start),
    postRepository.findEarliestCreatedAtFrom(filter, range.end),
  ]);

  return {
    posts,
    prev: prev ? toKey(prev) : null,
    next: next ? toKey(next) : null,
    nextCursor,
  };
}

/**
 * 新しい順に limit 件を取り出す。
 * cursor(記事の uuid)があれば、その記事より後ろ(古い方)だけを取る。
 * 「何件飛ばすか(?page=)」ではなく「どの記事の続きか」で決めるので、
 * 読んでいる途中に新しい記事が増えても、同じ記事が2回出たり抜けたりしない
 */
async function findPosts(
  filter: PostFilter,
  range: postRepository.DateRange | undefined,
  { cursor, limit }: PostPage,
): Promise<{ posts: PostListItem[]; nextCursor: string | null }> {
  let after: { id: bigint; createdAt: Date } | undefined;
  if (cursor) {
    const last = await postRepository.findCursorPosition(cursor);
    // 続きの目印の記事が無い(消された・おかしな値)ときは、続きは無いことにする
    if (!last) return { posts: [], nextCursor: null };
    after = last;
  }

  // 1件多く取り出して、続きがあるかを確かめる(多かった1件は返さない)
  const rows = await postRepository.findPostsPage(filter, { range, after, take: limit + 1 });
  const hasMore = rows.length > limit;
  const posts = rows.slice(0, limit);

  return {
    posts: posts.map(({ authorId, authorAvatarKey, createdAt, ...post }) => ({
      ...post,
      authorId: authorId.toString(),
      authorAvatar: avatarVersion(authorAvatarKey),
      createdAt: createdAt.toISOString(),
    })),
    nextCursor: hasMore ? posts[posts.length - 1].uuid : null,
  };
}
