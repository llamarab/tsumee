import { Hono } from "hono";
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
import {
  createPost,
  deletePost,
  getPostDetail,
  listMyPosts,
  removePostFromGroups,
  updatePost,
  updateVisibility,
  type RemoveFromGroupsError,
} from "../services/postService";

// 投稿の API(Controller。すべてログインが必要)。
// ここでは「入力のチェック → Service を呼ぶ → 結果を HTTP の形で返す」だけを行う。
// 処理の中身は services/postService.ts
export const posts = new Hono<AuthEnv>();
posts.use("*", requireLogin);

const NOT_FOUND = "見つかりません";
const NOT_MEMBER_OF_SELECTED = "選択したグループの中に、参加していないグループが含まれています";
const INVALID_OPERATION = "不正な操作です";

// 他人の投稿をグループから外せなかった理由ごとの、ステータスコードとエラー文
const removeFromGroupsErrors = {
  not_found: { status: 404, message: NOT_FOUND },
  own_post: { status: 400, message: "自分の投稿は「公開範囲を変更」から投稿先を変えてください" },
  no_groups: { status: 400, message: "外すグループを選んでください" },
  forbidden: { status: 403, message: "この投稿をグループから外す権限がありません" },
} as const satisfies Record<RemoveFromGroupsError, { status: 400 | 403 | 404; message: string }>;

// 自分の投稿の一覧(?author=me のみ対応。?date= / ?month= で期間を絞る)。
// ?cursor= / ?limit= で、続きを少しずつ取る(ページ分け)。
// ?q= があれば、タイトルか本文にその言葉が含まれる投稿だけにする
posts.get("/", async (c) => {
  if (c.req.query("author") !== "me") {
    return c.json({ error: "author=me を指定してください" }, 400);
  }
  const keyword = postSearchQuerySchema.safeParse(c.req.query("q") ?? "");
  if (!keyword.success) {
    return c.json({ error: firstError(keyword.error) }, 400);
  }
  // ページ分け(?cursor= / ?limit=)
  const page = postPageSchema.safeParse({
    cursor: c.req.query("cursor"),
    limit: c.req.query("limit"),
  });
  if (!page.success) {
    return c.json({ error: firstError(page.error) }, 400);
  }

  const user = c.get("user");
  return c.json(
    await listMyPosts(
      user.id,
      { keyword: keyword.data, date: c.req.query("date"), month: c.req.query("month") },
      page.data,
    ),
  );
});

// 投稿の詳細。見る人に合わせた情報(自分の投稿か、外せるグループなど)も返す
posts.get("/:uuid", async (c) => {
  const user = c.get("user");
  const uuid = c.req.param("uuid");
  if (!postUuidParam.safeParse(uuid).success) {
    return c.json({ error: NOT_FOUND }, 404);
  }

  const result = await getPostDetail(uuid, user.id);
  if (!result.ok) return c.json({ error: NOT_FOUND }, 404);

  const { post } = result;
  return c.json({
    uuid: post.uuid,
    title: post.title,
    body: post.body,
    authorName: post.authorName,
    isAuthor: post.isAuthor,
    // どのグループにも載っていない(投稿者だけが見られる)投稿か
    isPrivate: post.groupIds.length === 0,
    // 今載っているグループの数(外したあと非公開になるかの判定に使う)
    postGroupCount: post.groupIds.length,
    adminGroups: post.adminGroups.map((g) => ({ id: Number(g.id), name: g.name })),
    // どのグループに載っているかは、投稿者にだけ返す(公開範囲の変更で使う)
    linkedGroupIds: post.isAuthor ? post.groupIds.map(Number) : [],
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

  const result = await createPost(user.id, parsed.data);
  if (!result.ok) return c.json({ error: NOT_MEMBER_OF_SELECTED }, 400);

  return c.json({ uuid: result.uuid }, 201);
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

  const result = await updatePost(uuid, user.id, { title, body });
  if (!result.ok) return c.json({ error: "この投稿を編集する権限がありません" }, 403);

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

  const result = await updateVisibility(uuid, user.id, groupIds);
  if (!result.ok) {
    return result.reason === "forbidden"
      ? c.json({ error: "この投稿の公開範囲を変更する権限がありません" }, 403)
      : c.json({ error: NOT_MEMBER_OF_SELECTED }, 400);
  }

  return c.body(null, 204);
});

// 投稿そのものの削除。投稿先のすべてのグループから消えるので、投稿者本人だけができる
posts.delete("/:uuid", async (c) => {
  const user = c.get("user");
  const uuid = c.req.param("uuid");
  if (!postUuidParam.safeParse(uuid).success) {
    return c.json({ error: INVALID_OPERATION }, 400);
  }

  const result = await deletePost(uuid, user.id);
  if (!result.ok) {
    return result.reason === "not_found"
      ? c.json({ error: NOT_FOUND }, 404)
      : c.json({ error: "投稿を削除できるのは投稿者だけです" }, 403);
  }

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

  const result = await removePostFromGroups(uuid, user.id, groupIds);
  if (!result.ok) {
    const { status, message } = removeFromGroupsErrors[result.reason];
    return c.json({ error: message }, status);
  }

  // 外したグループ(web はその1つ目のページへ戻る)
  return c.json({ groupIds: result.groupIds });
});
