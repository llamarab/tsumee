import { runInTransaction } from "../repositories/db";
import * as membershipRepository from "../repositories/membershipRepository";
import * as postRepository from "../repositories/postRepository";
import { canViewPost, isMemberOfAll } from "./permissionService";
import { listPosts, type PostPage } from "./postListService";

// 投稿の処理の中身(Service)。HTTP のことは知らない。
// うまくいかなかったときは { ok: false, reason } を返し、ステータスコードに変えるのは routes/posts.ts

/** 自分の投稿の一覧。keyword があれば、タイトルか本文にその言葉が含まれる投稿だけにする */
export function listMyPosts(
  userId: bigint,
  query: { keyword: string; date?: string; month?: string },
  page: PostPage,
) {
  return listPosts(
    { authorId: userId, keyword: query.keyword },
    { date: query.date, month: query.month },
    page,
  );
}

/** 投稿の詳細。見る人に合わせた情報(自分の投稿か、外せるグループなど)も返す */
export async function getPostDetail(uuid: string, userId: bigint) {
  const post = await postRepository.findPostWithDetails(uuid);
  // 見る権限がない投稿は、存在しないのと同じ扱いにする(あるかどうかも教えない)
  if (!post || !(await canViewPost(userId, post))) {
    return { ok: false, reason: "not_found" } as const;
  }

  const isAuthor = post.authorId === userId;
  // 他人の投稿でも、自分が管理者のグループに載っていれば「グループから外す」ができる
  const adminGroups = isAuthor
    ? []
    : await membershipRepository.listAdminGroupsForPost(userId, post.id);

  return {
    ok: true,
    post: {
      uuid: post.uuid,
      title: post.title,
      body: post.body,
      authorName: post.author.username,
      isAuthor,
      groupIds: post.postGroups.map((pg) => pg.groupId),
      adminGroups,
    },
  } as const;
}

/** 投稿を作る。投稿先を選ばなかった場合は、投稿者だけが見られる非公開の投稿になる */
export async function createPost(
  userId: bigint,
  input: { title: string; body: string; groupIds: number[] },
): Promise<{ ok: true; uuid: string } | { ok: false; reason: "not_member" }> {
  if (!(await isMemberOfAll(userId, input.groupIds))) {
    return { ok: false, reason: "not_member" };
  }

  const post = await runInTransaction(async (tx) => {
    const created = await postRepository.createPost(
      { authorId: userId, title: input.title, body: input.body },
      tx,
    );
    // 投稿先が無い(非公開の投稿)ときは、グループとの紐付けを作らない
    await postRepository.linkPostToGroups(created.id, input.groupIds, tx);
    return created;
  });

  return { ok: true, uuid: post.uuid };
}

/** 投稿のタイトル・本文を変える(投稿者だけ) */
export async function updatePost(
  uuid: string,
  userId: bigint,
  input: { title: string; body: string },
): Promise<{ ok: true } | { ok: false; reason: "forbidden" }> {
  const post = await postRepository.findPostByUuid(uuid);
  if (!post || post.authorId !== userId) return { ok: false, reason: "forbidden" };

  await postRepository.updatePost(uuid, input);
  return { ok: true };
}

/**
 * 公開範囲(投稿先のグループ)を変える(投稿者だけ)。
 * すべて外すと、投稿者だけが見られる非公開の投稿になる
 */
export async function updateVisibility(
  uuid: string,
  userId: bigint,
  groupIds: number[],
): Promise<{ ok: true } | { ok: false; reason: "forbidden" | "not_member" }> {
  const post = await postRepository.findPostWithDetails(uuid);
  if (!post || post.authorId !== userId) return { ok: false, reason: "forbidden" };

  if (!(await isMemberOfAll(userId, groupIds))) return { ok: false, reason: "not_member" };

  // 今の紐付けと選択内容の差分だけを追加・解除する
  const linkedGroupIds = post.postGroups.map((pg) => Number(pg.groupId));
  const toAdd = groupIds.filter((id) => !linkedGroupIds.includes(id));
  const toRemove = linkedGroupIds.filter((id) => !groupIds.includes(id));

  await runInTransaction(async (tx) => {
    await postRepository.unlinkPostFromGroups(post.id, toRemove, tx);
    await postRepository.linkPostToGroups(post.id, toAdd, tx);
  });
  return { ok: true };
}

/** 投稿そのものを消す。投稿先のすべてのグループから消えるので、投稿者本人だけができる */
export async function deletePost(
  uuid: string,
  userId: bigint,
): Promise<{ ok: true } | { ok: false; reason: "not_found" | "forbidden" }> {
  const post = await postRepository.findPostByUuid(uuid);
  if (!post) return { ok: false, reason: "not_found" };
  if (post.authorId !== userId) return { ok: false, reason: "forbidden" };

  await runInTransaction(async (tx) => {
    await postRepository.unlinkPostFromAllGroups(post.id, tx);
    await postRepository.deletePost(uuid, tx);
  });
  return { ok: true };
}

/** 他人の投稿をグループから外せなかった理由 */
export type RemoveFromGroupsError = "not_found" | "own_post" | "no_groups" | "forbidden";

/**
 * 管理者が他人の投稿を、自分が管理者を務めるグループのうち選んだグループから外す。
 * 投稿そのものは消さないので、外さなかったグループには残る。
 * どのグループにも載らなくなった場合は、投稿者だけが見られる非公開の投稿になる
 */
export async function removePostFromGroups(
  uuid: string,
  userId: bigint,
  groupIds: number[],
): Promise<{ ok: true; groupIds: number[] } | { ok: false; reason: RemoveFromGroupsError }> {
  const post = await postRepository.findPostByUuid(uuid);
  if (!post) return { ok: false, reason: "not_found" };

  // 自分の投稿は「公開範囲を変更」から外せるので、ここでは扱わない
  if (post.authorId === userId) return { ok: false, reason: "own_post" };
  if (groupIds.length === 0) return { ok: false, reason: "no_groups" };

  // 選べるのは自分が管理者を務めるグループに限る
  const adminGroups = await membershipRepository.listAdminGroupsForPost(userId, post.id);
  const targetIds = adminGroups.map((g) => Number(g.id)).filter((id) => groupIds.includes(id));
  if (targetIds.length !== groupIds.length) return { ok: false, reason: "forbidden" };

  await postRepository.unlinkPostFromGroups(post.id, targetIds);

  // 外したグループ(web はその1つ目のページへ戻る)
  return { ok: true, groupIds: targetIds };
}
