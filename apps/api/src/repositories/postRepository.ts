import crypto from "node:crypto";
import { prisma, type Prisma } from "@tsumee/db";
import { escapeLikePattern } from "../like";
import type { Db, Id, IdList } from "./db";

// 投稿(posts)と、投稿とグループの紐付け(post_groups)の DB とのやり取り

// ---------- 1件の投稿 ----------

/** 投稿を uuid で探す(なければ null) */
export function findPostByUuid(uuid: string) {
  return prisma.post.findUnique({ where: { uuid } });
}

/** 投稿を、投稿者の名前と載っているグループの id と一緒に探す(なければ null) */
export function findPostWithDetails(uuid: string) {
  return prisma.post.findUnique({
    where: { uuid },
    include: { author: { select: { username: true } }, postGroups: { select: { groupId: true } } },
  });
}

/** 投稿を作る(uuid はここで振る) */
export function createPost(data: { authorId: Id; title: string; body: string }, db: Db = prisma) {
  return db.post.create({ data: { uuid: crypto.randomUUID(), ...data } });
}

/** 投稿のタイトル・本文を変える */
export async function updatePost(uuid: string, data: { title: string; body: string }) {
  await prisma.post.update({ where: { uuid }, data });
}

/** 投稿を消す(グループとの紐付けは、先に消しておく) */
export async function deletePost(uuid: string, db: Db = prisma): Promise<void> {
  await db.post.delete({ where: { uuid } });
}

/** ユーザーの投稿を、グループとの紐付けごと全部消す(アカウントを消すとき) */
export async function deletePostsOfAuthor(authorId: Id, db: Db = prisma): Promise<void> {
  await db.postGroup.deleteMany({ where: { post: { authorId } } });
  await db.post.deleteMany({ where: { authorId } });
}

// ---------- 投稿とグループの紐付け ----------

/** 投稿をグループに載せる */
export async function linkPostToGroups(postId: Id, groupIds: IdList, db: Db = prisma) {
  if (groupIds.length === 0) return;
  await db.postGroup.createMany({ data: groupIds.map((groupId) => ({ postId, groupId })) });
}

/** 投稿を、渡したグループから外す */
export async function unlinkPostFromGroups(postId: Id, groupIds: IdList, db: Db = prisma) {
  await db.postGroup.deleteMany({ where: { postId, groupId: { in: groupIds } } });
}

/** 投稿を、すべてのグループから外す */
export async function unlinkPostFromAllGroups(postId: Id, db: Db = prisma) {
  await db.postGroup.deleteMany({ where: { postId } });
}

/** あるユーザーの投稿を、そのグループから外す(グループを抜けた・除名されたとき) */
export async function unlinkUserPostsFromGroup(userId: Id, groupId: Id, db: Db = prisma) {
  await db.postGroup.deleteMany({ where: { groupId, post: { authorId: userId } } });
}

/** そのグループに載っている投稿を、すべてそのグループから外す(グループを消すとき) */
export async function unlinkAllPostsFromGroup(groupId: Id, db: Db = prisma) {
  await db.postGroup.deleteMany({ where: { groupId } });
}

/** そのグループに載っている投稿それぞれが、いくつのグループに載っているか */
export async function countGroupsOfPostsInGroup(groupId: Id): Promise<number[]> {
  const posts = await prisma.post.findMany({
    where: { postGroups: { some: { groupId } } },
    select: { _count: { select: { postGroups: true } } },
  });
  return posts.map((p) => p._count.postGroups);
}

// ---------- 投稿の一覧 ----------

/** 一覧に出す投稿の絞り込み。指定したものすべてに当てはまる投稿にする */
export type PostFilter = {
  /** この人の投稿 */
  authorId?: Id;
  /** このグループに載っている投稿 */
  groupId?: Id;
  /** タイトルか本文に、この言葉が含まれる投稿 */
  keyword?: string;
};

/** 期間。start 以上 end 未満 */
export type DateRange = { start: Date; end: Date };

export type PostListRow = {
  uuid: string;
  title: string;
  authorId: bigint;
  authorName: string;
  /** 書いた人のアイコンの写真の保存場所での名前(写真がなければ null) */
  authorAvatarKey: string | null;
  createdAt: Date;
};

// 絞り込みを、Prisma の where の形にする
function toWhere(filter: PostFilter): Prisma.PostWhereInput {
  const conditions: Prisma.PostWhereInput[] = [];
  if (filter.authorId !== undefined) conditions.push({ authorId: filter.authorId });
  if (filter.groupId !== undefined) {
    conditions.push({ postGroups: { some: { groupId: filter.groupId } } });
  }
  if (filter.keyword) {
    // % や _ を、何にでも一致する記号ではなく、ただの文字として探す。
    // contains は LIKE '%q%' になる。大文字・小文字は DB の照合順序(utf8mb4 の _ci)で区別しない
    const q = escapeLikePattern(filter.keyword);
    conditions.push({ OR: [{ title: { contains: q } }, { body: { contains: q } }] });
  }
  return { AND: conditions };
}

/** 続きの目印の投稿(cursor の uuid の投稿)の、並び順を決める値(なければ null) */
export function findCursorPosition(uuid: string) {
  return prisma.post.findUnique({ where: { uuid }, select: { id: true, createdAt: true } });
}

/**
 * 新しい順に、多くて take 件を取り出す。並び順は「作った日時の新しい順 → 同じ日時なら id の大きい順」。
 * 日時だけだと、同じ日時の記事があったときに順番が決まらず、ページの境目で抜けたり重なったりするため。
 * after(続きの目印の投稿)があれば、それより後ろ(古い方)だけを取る
 */
export async function findPostsPage(
  filter: PostFilter,
  options: { range?: DateRange; after?: { id: bigint; createdAt: Date }; take: number },
): Promise<PostListRow[]> {
  const { range, after, take } = options;
  const rows = await prisma.post.findMany({
    where: {
      AND: [
        toWhere(filter),
        range ? { createdAt: { gte: range.start, lt: range.end } } : {},
        after
          ? {
              OR: [
                { createdAt: { lt: after.createdAt } },
                { createdAt: after.createdAt, id: { lt: after.id } },
              ],
            }
          : {},
      ],
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take,
    include: { author: { select: { username: true, avatarKey: true } } },
  });
  return rows.map((post) => ({
    uuid: post.uuid,
    title: post.title,
    authorId: post.authorId,
    authorName: post.author.username,
    authorAvatarKey: post.author.avatarKey,
    createdAt: post.createdAt,
  }));
}

/** date より前で、いちばん新しい投稿の作った日時(なければ null) */
export async function findLatestCreatedAtBefore(filter: PostFilter, date: Date) {
  const post = await prisma.post.findFirst({
    where: { AND: [toWhere(filter), { createdAt: { lt: date } }] },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true },
  });
  return post?.createdAt ?? null;
}

/** date 以降で、いちばん古い投稿の作った日時(なければ null) */
export async function findEarliestCreatedAtFrom(filter: PostFilter, date: Date) {
  const post = await prisma.post.findFirst({
    where: { AND: [toWhere(filter), { createdAt: { gte: date } }] },
    orderBy: { createdAt: "asc" },
    select: { createdAt: true },
  });
  return post?.createdAt ?? null;
}
