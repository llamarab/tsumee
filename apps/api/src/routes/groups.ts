import { Hono } from "hono";
import {
  createGroupSchema,
  deleteGroupSchema,
  firstError,
  postPageSchema,
  postSearchQuerySchema,
  groupIdParam,
  memberActionSchema,
  parseParam,
  setAdminRoleSchema,
  updateGroupSchema,
} from "@tsumee/shared/validation";
import { bodyLimit } from "hono/body-limit";
import { LIMITS } from "@tsumee/shared/limits";
import { requireLogin, type AuthEnv } from "../auth";
import { getGroupAvatarImage, setGroupAvatar } from "../services/avatarService";
import { AVATAR_ERRORS, avatarImageHeaders, readJson } from "../http";
import {
  createGroup,
  deleteGroup,
  getGroupDetail,
  getInviteCode,
  leaveGroup,
  listGroupPosts,
  removeMember,
  setMemberRole,
  updateGroup,
  type RemoveMemberError,
  type SetRoleError,
} from "../services/groupService";

// グループの API(Controller。すべてログインが必要)。
// ここでは「入力のチェック → Service を呼ぶ → 結果を HTTP の形で返す」だけを行う。
// 処理の中身は services/groupService.ts
export const groups = new Hono<AuthEnv>();
groups.use("*", requireLogin);

const NOT_FOUND = { error: "見つかりません" };
const INVALID_OPERATION = { error: "不正な操作です" };
const NO_PERMISSION = { error: "権限がありません" };
const NOT_JOINED = "このメンバーはグループに参加していません";

// メンバーを除名できなかった理由ごとの、ステータスコードとエラー文
const removeMemberErrors = {
  forbidden: { status: 403, message: NO_PERMISSION.error },
  self: { status: 400, message: "自分自身は除名できません" },
  not_member: { status: 400, message: NOT_JOINED },
  target_is_admin: { status: 400, message: "管理者は除名できません" },
} as const satisfies Record<RemoveMemberError, { status: 400 | 403; message: string }>;

// 管理者を付けたり外したりできなかった理由ごとの、ステータスコードとエラー文
const setRoleErrors = {
  forbidden: { status: 403, message: NO_PERMISSION.error },
  self: { status: 400, message: "自分自身の権限は変更できません" },
  not_member: { status: 400, message: NOT_JOINED },
} as const satisfies Record<SetRoleError, { status: 400 | 403; message: string }>;

// グループの作成。作成者は管理者として参加する
groups.post("/", async (c) => {
  const user = c.get("user");
  const parsed = createGroupSchema.safeParse(await readJson(c));
  if (!parsed.success) {
    return c.json({ error: firstError(parsed.error) }, 400);
  }

  const group = await createGroup(user.id, parsed.data);
  return c.json({ id: Number(group.id) }, 201);
});

// グループの詳細(グループページ・編集ページで使う)。メンバーだけが見られる
groups.get("/:id", async (c) => {
  const user = c.get("user");
  const groupId = parseParam(groupIdParam, c.req.param("id"));
  if (groupId === null) return c.json(NOT_FOUND, 404);

  const result = await getGroupDetail(groupId, user.id);
  if (!result.ok) return c.json(NOT_FOUND, 404);

  const { group } = result;
  return c.json({
    id: group.id,
    name: group.name,
    description: group.description,
    // アイコンの写真の版(写真がなければ null)。画像は GET /groups/:id/avatar で読む
    avatar: group.avatar,
    myRole: group.myRole,
    isOwner: group.isOwner,
    // 招待リンクはメンバーなら誰でもコピーできる(1グループ1つなので、誰が押しても同じリンク)
    inviteCode: group.inviteCode,
    members: group.members.map((m) => ({ ...m, userId: m.userId.toString() })),
    soloPostsCount: group.soloPostsCount,
  });
});

// グループの名前・説明の変更(管理者だけ)
groups.patch("/:id", async (c) => {
  const user = c.get("user");
  const input = await readJson(c);
  const parsed = updateGroupSchema.safeParse({
    groupId: c.req.param("id"),
    name: input.name,
    description: input.description,
  });
  if (!parsed.success) {
    return c.json({ error: firstError(parsed.error) }, 400);
  }
  const { groupId, name, description } = parsed.data;

  const result = await updateGroup(groupId, user.id, { name, description });
  if (!result.ok) return c.json({ error: "このグループを編集する権限がありません" }, 403);

  return c.body(null, 204);
});

// グループの削除(作成者だけ)。投稿本体は削除せず、このグループとの紐付けだけ解除する
groups.delete("/:id", async (c) => {
  const user = c.get("user");
  const input = await readJson(c);
  const parsed = deleteGroupSchema.safeParse({
    groupId: c.req.param("id"),
    confirmName: input.confirmName,
  });
  if (!parsed.success) return c.json(INVALID_OPERATION, 400);
  const { groupId, confirmName } = parsed.data;

  const result = await deleteGroup(groupId, user.id, confirmName);
  if (!result.ok) {
    return result.reason === "forbidden"
      ? c.json(NO_PERMISSION, 403)
      : c.json({ error: "グループ名が一致しません" }, 400);
  }

  return c.body(null, 204);
});

// グループのアイコンを写真にする(管理者だけ)。本文は画像そのもの(ブラウザで丸く切り取ったもの)
groups.put(
  "/:id/avatar",
  bodyLimit({
    maxSize: LIMITS.avatarUploadBytes,
    onError: (c) => c.json({ error: AVATAR_ERRORS.too_large }, 413),
  }),
  async (c) => {
    const groupId = parseParam(groupIdParam, c.req.param("id"));
    if (groupId === null) return c.json(INVALID_OPERATION, 400);

    const result = await setGroupAvatar(
      groupId,
      c.get("user").id,
      Buffer.from(await c.req.arrayBuffer()),
    );
    if (!result.ok) {
      return result.reason === "forbidden"
        ? c.json({ error: "このグループを編集する権限がありません" }, 403)
        : c.json({ error: AVATAR_ERRORS[result.reason] }, 400);
    }
    return c.json({ avatar: result.avatar });
  },
);

// グループのアイコンの画像(メンバーだけ)。見られない・写真がないときは、どちらも 404
groups.get("/:id/avatar", async (c) => {
  const groupId = parseParam(groupIdParam, c.req.param("id"));
  if (groupId === null) return c.json(NOT_FOUND, 404);

  const image = await getGroupAvatarImage(c.get("user").id, groupId);
  if (!image) return c.json(NOT_FOUND, 404);

  return c.body(new Uint8Array(image), 200, avatarImageHeaders);
});

// グループを抜ける(作成者は抜けられない)
groups.delete("/:id/members/me", async (c) => {
  const user = c.get("user");
  const groupId = parseParam(groupIdParam, c.req.param("id"));
  if (groupId === null) return c.json(INVALID_OPERATION, 400);

  const result = await leaveGroup(groupId, user.id);
  if (!result.ok) {
    return c.json({ error: "グループの作成者はグループを抜けられません" }, 400);
  }

  return c.body(null, 204);
});

// メンバーの除名(管理者だけ。管理者や自分自身は除名できない)
groups.delete("/:id/members/:userId", async (c) => {
  const user = c.get("user");
  const parsed = memberActionSchema.safeParse({
    groupId: c.req.param("id"),
    userId: c.req.param("userId"),
  });
  if (!parsed.success) return c.json(INVALID_OPERATION, 400);
  const { groupId, userId: targetUserId } = parsed.data;

  const result = await removeMember(groupId, user.id, targetUserId);
  if (!result.ok) {
    const { status, message } = removeMemberErrors[result.reason];
    return c.json({ error: message }, status);
  }

  return c.body(null, 204);
});

// 管理者の付与・剥奪(作成者だけ。作成者自身の権限は変えられない)
groups.patch("/:id/members/:userId", async (c) => {
  const user = c.get("user");
  const input = await readJson(c);
  const parsed = setAdminRoleSchema.safeParse({
    groupId: c.req.param("id"),
    userId: c.req.param("userId"),
    role: input.role,
  });
  if (!parsed.success) return c.json(INVALID_OPERATION, 400);
  const { groupId, userId: targetUserId, role } = parsed.data;

  const result = await setMemberRole(groupId, user.id, targetUserId, role);
  if (!result.ok) {
    const { status, message } = setRoleErrors[result.reason];
    return c.json({ error: message }, status);
  }

  return c.body(null, 204);
});

// 招待コードを返す(まだ無ければ作る)。メンバーなら誰でもできる。
// 招待コードは1グループにつき1つで、作り直しはしない(一度渡したリンクがずっと使える)
groups.post("/:id/invite-code", async (c) => {
  const user = c.get("user");
  const groupId = parseParam(groupIdParam, c.req.param("id"));
  if (groupId === null) return c.json(INVALID_OPERATION, 400);

  const result = await getInviteCode(groupId, user.id);
  if (!result.ok) return c.json({ error: "このグループのメンバーではありません" }, 403);

  return c.json({ code: result.code });
});

// グループの投稿一覧(?date= / ?month= で期間を絞る。?cursor= / ?limit= で続きを取る)。メンバーだけが見られる。
// ?q= があれば、タイトルか本文にその言葉が含まれる投稿だけにする(自分の投稿一覧と同じ)
groups.get("/:id/posts", async (c) => {
  const user = c.get("user");
  const groupId = parseParam(groupIdParam, c.req.param("id"));
  if (groupId === null) return c.json(NOT_FOUND, 404);

  const keyword = postSearchQuerySchema.safeParse(c.req.query("q") ?? "");
  if (!keyword.success) {
    return c.json({ error: firstError(keyword.error) }, 400);
  }

  const page = postPageSchema.safeParse({
    cursor: c.req.query("cursor"),
    limit: c.req.query("limit"),
  });
  if (!page.success) {
    return c.json({ error: firstError(page.error) }, 400);
  }

  const result = await listGroupPosts(
    groupId,
    user.id,
    { keyword: keyword.data, date: c.req.query("date"), month: c.req.query("month") },
    page.data,
  );
  // メンバーでなければ、グループがあるかどうかも教えない
  if (!result.ok) return c.json(NOT_FOUND, 404);

  return c.json(result.result);
});
