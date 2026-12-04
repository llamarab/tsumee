import crypto from "node:crypto";
import { Hono } from "hono";
import { prisma } from "@noname/db";
import {
  createPostSchema,
  firstError,
  postPageSchema,
  postSearchQuerySchema,
  postUuidParam,
  removePostFromGroupsSchema,
  updatePostSchema,
  updateVisibilitySchema,
} from "@noname/shared/validation";
import { requireLogin, type AuthEnv } from "../auth";
import { readJson } from "../http";
import { canViewPost, getAdminGroupsForPost, isMemberOfAll } from "../permissions";
import { escapeLikePattern } from "../like";
import { listPosts } from "../postList";

// 投稿の API(すべてログインが必要)
export const posts = new Hono<AuthEnv>();
posts.use("*", requireLogin);

const NOT_MEMBER_OF_SELECTED = "選択したグループの中に、参加していないグループが含まれています";
const INVALID_OPERATION = "不正な操作です";

// 自分の投稿の一覧(?author=me のみ対応。?date= / ?month= で期間を絞る)。
// ?cursor= / ?limit= で、続きを少しずつ取る(ページ分け)。
// ?q= があれば、タイトルか本文にその言葉が含まれる投稿だけにする
posts.get("/", async (c) => {
  if (c.req.query("author") !== "me") {
    return c.json({ error: "author=me を指定してください" }, 400);
  }
  const parsedQuery = postSearchQuerySchema.safeParse(c.req.query("q") ?? "");
  if (!parsedQuery.success) {
    return c.json({ error: firstError(parsedQuery.error) }, 400);
  }
  // ページ分け(?cursor= / ?limit=)
  const page = postPageSchema.safeParse({
    cursor: c.req.query("cursor"),
    limit: c.req.query("limit"),
  });
  if (!page.success) {
    return c.json({ error: firstError(page.error) }, 400);
  }
  // % や _ を、何にでも一致する記号ではなく、ただの文字として探す
  const q = escapeLikePattern(parsedQuery.data);
  const user = c.get("user");
  return c.json(
    await listPosts(
      q
        ? {
            authorId: user.id,
            // contains は LIKE '%q%' になる。大文字・小文字は DB の照合順序(utf8mb4 の _ci)で区別しない
            OR: [{ title: { contains: q } }, { body: { contains: q } }],
          }
        : { authorId: user.id },
      { date: c.req.query("date"), month: c.req.query("month") },
      page.data,
    ),
  );
});

// 投稿の詳細。見る人に合わせた情報(自分の投稿か、外せるグループなど)も返す
posts.get("/:uuid", async (c) => {
  const user = c.get("user");
  const uuid = c.req.param("uuid");
  if (!postUuidParam.safeParse(uuid).success) {
    return c.json({ error: "見つかりません" }, 404);
  }

  const post = await prisma.post.findUnique({
    where: { uuid },
    include: { author: { select: { username: true } }, postGroups: { select: { groupId: true } } },
  });
  // 見る権限がない投稿は、存在しないのと同じ扱いにする(あるかどうかも教えない)
  if (!post || !(await canViewPost(user.id, post))) {
    return c.json({ error: "見つかりません" }, 404);
  }

  const isAuthor = post.authorId === user.id;
  // 他人の投稿でも、自分が管理者のグループに載っていれば「グループから外す」ができる
  const adminGroups = isAuthor ? [] : await getAdminGroupsForPost(user.id, post.id);

  return c.json({
    uuid: post.uuid,
    title: post.title,
    body: post.body,
    authorName: post.author.username,
    isAuthor,
    // どのグループにも載っていない(投稿者だけが見られる)投稿か
    isPrivate: post.postGroups.length === 0,
    // 今載っているグループの数(外したあと非公開になるかの判定に使う)
    postGroupCount: post.postGroups.length,
    adminGroups: adminGroups.map((g) => ({ id: Number(g.id), name: g.name })),
    // どのグループに載っているかは、投稿者にだけ返す(公開範囲の変更で使う)
    linkedGroupIds: isAuthor ? post.postGroups.map((pg) => Number(pg.groupId)) : [],
  });
});

// 投稿の作成。投稿先を選ばなかった場合は、投稿者だけが見られる非公開の投稿になる
posts.post("/", async (c) => {
  const user = c.get("user");
  const input = await readJson(c);
  const parsed = createPostSchema.safeParse({
    title: input.title,
    body: input.body,
    groupIds: input.groupIds,
  });
  if (!parsed.success) {
    return c.json({ error: firstError(parsed.error) }, 400);
  }
  const { title, body, groupIds } = parsed.data;

  if (!(await isMemberOfAll(user.id, groupIds))) {
    return c.json({ error: NOT_MEMBER_OF_SELECTED }, 400);
  }

  const post = await prisma.$transaction(async (tx) => {
    const created = await tx.post.create({
      data: { uuid: crypto.randomUUID(), authorId: user.id, title, body },
    });
    // 投稿先が無い(非公開の投稿)ときは、グループとの紐付けを作らない
    if (groupIds.length > 0) {
      await tx.postGroup.createMany({
        data: groupIds.map((groupId) => ({ postId: created.id, groupId })),
      });
    }
    return created;
  });

  return c.json({ uuid: post.uuid }, 201);
});

// 投稿の編集(投稿者だけ)
posts.patch("/:uuid", async (c) => {
  const user = c.get("user");
  const input = await readJson(c);
  const parsed = updatePostSchema.safeParse({
    uuid: c.req.param("uuid"),
    title: input.title,
    body: input.body,
  });
  if (!parsed.success) {
    return c.json({ error: firstError(parsed.error) }, 400);
  }
  const { uuid, title, body } = parsed.data;

  const post = await prisma.post.findUnique({ where: { uuid } });
  if (!post || post.authorId !== user.id) {
    return c.json({ error: "この投稿を編集する権限がありません" }, 403);
  }

  await prisma.post.update({ where: { uuid }, data: { title, body } });
  return c.body(null, 204);
});

// 公開範囲(投稿先のグループ)の変更(投稿者だけ)。
// すべて外すと、投稿者だけが見られる非公開の投稿になる
posts.put("/:uuid/groups", async (c) => {
  const user = c.get("user");
  const input = await readJson(c);
  const parsed = updateVisibilitySchema.safeParse({
    uuid: c.req.param("uuid"),
    groupIds: input.groupIds,
  });
  if (!parsed.success) {
    return c.json({ error: firstError(parsed.error) }, 400);
  }
  const { uuid, groupIds } = parsed.data;

  const post = await prisma.post.findUnique({ where: { uuid }, include: { postGroups: true } });
  if (!post || post.authorId !== user.id) {
    return c.json({ error: "この投稿の公開範囲を変更する権限がありません" }, 403);
  }

  if (!(await isMemberOfAll(user.id, groupIds))) {
    return c.json({ error: NOT_MEMBER_OF_SELECTED }, 400);
  }

  // 今の紐付けと選択内容の差分だけを追加・解除する
  const linkedGroupIds = post.postGroups.map((pg) => Number(pg.groupId));
  const toAdd = groupIds.filter((id) => !linkedGroupIds.includes(id));
  const toRemove = linkedGroupIds.filter((id) => !groupIds.includes(id));

  await prisma.$transaction(async (tx) => {
    await tx.postGroup.deleteMany({ where: { postId: post.id, groupId: { in: toRemove } } });
    await tx.postGroup.createMany({
      data: toAdd.map((groupId) => ({ postId: post.id, groupId })),
    });
  });

  return c.body(null, 204);
});

// 投稿そのものの削除。投稿先のすべてのグループから消えるので、投稿者本人だけができる
posts.delete("/:uuid", async (c) => {
  const user = c.get("user");
  const uuid = c.req.param("uuid");
  if (!postUuidParam.safeParse(uuid).success) {
    return c.json({ error: INVALID_OPERATION }, 400);
  }

  const post = await prisma.post.findUnique({ where: { uuid } });
  if (!post) {
    return c.json({ error: "見つかりません" }, 404);
  }
  if (post.authorId !== user.id) {
    return c.json({ error: "投稿を削除できるのは投稿者だけです" }, 403);
  }

  await prisma.$transaction(async (tx) => {
    await tx.postGroup.deleteMany({ where: { postId: post.id } });
    await tx.post.delete({ where: { uuid } });
  });

  return c.body(null, 204);
});

// 管理者が他人の投稿を、自分が管理者を務めるグループのうち選んだグループから外す。
// 投稿そのものは消さないので、外さなかったグループには残る。
// どのグループにも載らなくなった場合は、投稿者だけが見られる非公開の投稿になる
posts.delete("/:uuid/groups", async (c) => {
  const user = c.get("user");
  const input = await readJson(c);
  const parsed = removePostFromGroupsSchema.safeParse({
    uuid: c.req.param("uuid"),
    groupIds: input.groupIds,
  });
  if (!parsed.success) {
    return c.json({ error: INVALID_OPERATION }, 400);
  }
  const { uuid, groupIds } = parsed.data;

  const post = await prisma.post.findUnique({ where: { uuid } });
  if (!post) {
    return c.json({ error: "見つかりません" }, 404);
  }

  // 自分の投稿は「公開範囲を変更」から外せるので、ここでは扱わない
  if (post.authorId === user.id) {
    return c.json({ error: "自分の投稿は「公開範囲を変更」から投稿先を変えてください" }, 400);
  }
  if (groupIds.length === 0) {
    return c.json({ error: "外すグループを選んでください" }, 400);
  }

  // 選べるのは自分が管理者を務めるグループに限る
  const adminGroups = await getAdminGroupsForPost(user.id, post.id);
  const targetIds = adminGroups.map((g) => Number(g.id)).filter((id) => groupIds.includes(id));
  if (targetIds.length !== groupIds.length) {
    return c.json({ error: "この投稿をグループから外す権限がありません" }, 403);
  }

  await prisma.postGroup.deleteMany({ where: { postId: post.id, groupId: { in: targetIds } } });

  // 外したグループ(web はその1つ目のページへ戻る)
  return c.json({ groupIds: targetIds });
});
