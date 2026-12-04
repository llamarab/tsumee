import crypto from "node:crypto";
import { Hono } from "hono";
import { prisma, type Prisma } from "@noname/db";
import {
  createGroupSchema,
  deleteGroupSchema,
  firstError,
  postPageSchema,
  groupIdParam,
  memberActionSchema,
  parseParam,
  setAdminRoleSchema,
  updateGroupSchema,
} from "@noname/shared/validation";
import { requireLogin, type AuthEnv } from "../auth";
import { readJson } from "../http";
import { listPosts } from "../postList";

// グループの API(すべてログインが必要)
export const groups = new Hono<AuthEnv>();
groups.use("*", requireLogin);

const NOT_FOUND = { error: "見つかりません" };
const INVALID_OPERATION = { error: "不正な操作です" };
const NO_PERMISSION = { error: "権限がありません" };

// あるユーザーの投稿と、指定したグループとの紐付けを解除する。
// グループから抜けた・除名されたときに使う。投稿本体は削除せず、
// 紐付けが0件になった投稿は、投稿者本人のみ閲覧できる非公開の投稿として残る
async function unlinkUserPostsFromGroup(
  tx: Prisma.TransactionClient,
  userId: bigint,
  groupId: number,
) {
  await tx.postGroup.deleteMany({ where: { groupId, post: { authorId: userId } } });
}

// グループの作成。作成者は管理者として参加する
groups.post("/", async (c) => {
  const user = c.get("user");
  const parsed = createGroupSchema.safeParse(await readJson(c));
  if (!parsed.success) {
    return c.json({ error: firstError(parsed.error) }, 400);
  }
  const { name, description } = parsed.data;

  // グループ作成 + 作成者を管理者として参加させる、を1つのトランザクションにまとめる
  const group = await prisma.$transaction(async (tx) => {
    const group = await tx.groupTable.create({ data: { name, description, createdBy: user.id } });
    await tx.groupMembership.create({
      data: { groupId: group.id, userId: user.id, role: "admin" },
    });
    return group;
  });

  return c.json({ id: Number(group.id) }, 201);
});

// グループの詳細(グループページ・編集ページで使う)。メンバーだけが見られる
groups.get("/:id", async (c) => {
  const user = c.get("user");
  const groupId = parseParam(groupIdParam, c.req.param("id"));
  if (groupId === null) return c.json(NOT_FOUND, 404);

  const membership = await prisma.groupMembership.findUnique({
    where: { groupId_userId: { groupId, userId: user.id } },
    include: { group: { include: { inviteCode: { select: { code: true } } } } },
  });
  // メンバーでなければ、グループがあるかどうかも教えない
  if (!membership) return c.json(NOT_FOUND, 404);

  const { group } = membership;
  const members = await prisma.groupMembership.findMany({
    where: { groupId },
    include: { user: { select: { username: true } } },
    orderBy: { id: "asc" },
  });

  // 作成者(グループを作った人)は管理者とは別の役割として扱う。
  // 作成者のメンバー情報の role も "admin" なので、管理者ができる操作はすべて作成者もできる
  const isOwner = group.createdBy === user.id;

  // グループの削除は作成者だけ。削除の確認ダイアログに出す
  // 「このグループにしか載っていない投稿の数」(削除後は投稿者だけが見られる非公開の投稿になる)
  let soloPostsCount: number | null = null;
  if (isOwner) {
    const posts = await prisma.post.findMany({
      where: { postGroups: { some: { groupId } } },
      select: { _count: { select: { postGroups: true } } },
    });
    soloPostsCount = posts.filter((p) => p._count.postGroups <= 1).length;
  }

  return c.json({
    id: groupId,
    name: group.name,
    description: group.description,
    myRole: membership.role,
    isOwner,
    // 招待リンクはメンバーなら誰でもコピーできる(1グループ1つなので、誰が押しても同じリンク)
    inviteCode: group.inviteCode?.code ?? null,
    members: members.map((m) => ({
      userId: m.userId.toString(),
      username: m.user.username,
      role: m.role,
      isOwner: m.userId === group.createdBy,
      isMe: m.userId === user.id,
    })),
    soloPostsCount,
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

  const membership = await prisma.groupMembership.findUnique({
    where: { groupId_userId: { groupId, userId: user.id } },
  });
  if (!membership || membership.role !== "admin") {
    return c.json({ error: "このグループを編集する権限がありません" }, 403);
  }

  await prisma.groupTable.update({ where: { id: groupId }, data: { name, description } });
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

  const group = await prisma.groupTable.findUnique({ where: { id: groupId } });
  // グループの削除は作成者のみ可能(管理者でも削除はできない)
  if (!group || group.createdBy !== user.id) return c.json(NO_PERMISSION, 403);

  // 作成者以外のメンバーがいるときだけ、確認のためグループ名の入力を求める。
  // 画面側の表示に頼らず、ここでもメンバー数を数えて判定する
  const memberCount = await prisma.groupMembership.count({ where: { groupId } });
  if (memberCount > 1 && confirmName !== group.name) {
    return c.json({ error: "グループ名が一致しません" }, 400);
  }

  await prisma.$transaction(async (tx) => {
    // 紐付けが0件になった投稿は、投稿者本人のみ閲覧できる非公開の投稿として残る
    await tx.postGroup.deleteMany({ where: { groupId } });
    await tx.groupMembership.deleteMany({ where: { groupId } });
    await tx.inviteCode.deleteMany({ where: { groupId } });
    await tx.groupTable.delete({ where: { id: groupId } });
  });

  return c.body(null, 204);
});

// グループを抜ける(作成者は抜けられない)
groups.delete("/:id/members/me", async (c) => {
  const user = c.get("user");
  const groupId = parseParam(groupIdParam, c.req.param("id"));
  if (groupId === null) return c.json(INVALID_OPERATION, 400);

  const group = await prisma.groupTable.findUnique({ where: { id: groupId } });
  // 作成者はグループを抜けられない(画面にもボタンを出していないが、直接送信された場合に備える)
  if (group && group.createdBy === user.id) {
    return c.json({ error: "グループの作成者はグループを抜けられません" }, 400);
  }

  await prisma.$transaction(async (tx) => {
    // 抜けた本人の投稿とこのグループとの紐付けだけを解除する
    await unlinkUserPostsFromGroup(tx, user.id, groupId);
    await tx.groupMembership.deleteMany({ where: { groupId, userId: user.id } });
  });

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

  const myMembership = await prisma.groupMembership.findUnique({
    where: { groupId_userId: { groupId, userId: user.id } },
  });
  if (!myMembership || myMembership.role !== "admin") return c.json(NO_PERMISSION, 403);

  if (targetUserId === user.id) {
    return c.json({ error: "自分自身は除名できません" }, 400);
  }

  const target = await prisma.groupMembership.findUnique({
    where: { groupId_userId: { groupId, userId: targetUserId } },
  });
  if (!target) {
    return c.json({ error: "このメンバーはグループに参加していません" }, 400);
  }
  if (target.role === "admin") {
    return c.json({ error: "管理者は除名できません" }, 400);
  }

  await prisma.$transaction(async (tx) => {
    // 自分で抜けた時と同様、除名された人の投稿とこのグループとの紐付けだけを解除する
    await unlinkUserPostsFromGroup(tx, targetUserId, groupId);
    await tx.groupMembership.delete({
      where: { groupId_userId: { groupId, userId: targetUserId } },
    });
  });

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

  const group = await prisma.groupTable.findUnique({ where: { id: groupId } });
  if (!group || group.createdBy !== user.id) return c.json(NO_PERMISSION, 403);

  if (targetUserId === user.id) {
    return c.json({ error: "自分自身の権限は変更できません" }, 400);
  }

  const target = await prisma.groupMembership.findUnique({
    where: { groupId_userId: { groupId, userId: targetUserId } },
  });
  if (!target) {
    return c.json({ error: "このメンバーはグループに参加していません" }, 400);
  }

  await prisma.groupMembership.update({
    where: { groupId_userId: { groupId, userId: targetUserId } },
    data: { role },
  });
  return c.body(null, 204);
});

// 招待コードを返す(まだ無ければ作る)。メンバーなら誰でもできる。
// 招待コードは1グループにつき1つで、作り直しはしない(一度渡したリンクがずっと使える)
groups.post("/:id/invite-code", async (c) => {
  const user = c.get("user");
  const groupId = parseParam(groupIdParam, c.req.param("id"));
  if (groupId === null) return c.json(INVALID_OPERATION, 400);

  const membership = await prisma.groupMembership.findUnique({
    where: { groupId_userId: { groupId, userId: user.id } },
  });
  if (!membership) {
    return c.json({ error: "このグループのメンバーではありません" }, 403);
  }

  // 同時に押されても2つ作られないよう、upsert の update は空にして既存のコードをそのまま返す
  const invite = await prisma.inviteCode.upsert({
    where: { groupId },
    create: { groupId, code: crypto.randomBytes(8).toString("hex"), createdBy: user.id },
    update: {},
  });

  return c.json({ code: invite.code });
});

// グループの投稿一覧(?date= / ?month= で期間を絞る。?cursor= / ?limit= で続きを取る)。メンバーだけが見られる
groups.get("/:id/posts", async (c) => {
  const user = c.get("user");
  const groupId = parseParam(groupIdParam, c.req.param("id"));
  if (groupId === null) return c.json(NOT_FOUND, 404);

  const membership = await prisma.groupMembership.findUnique({
    where: { groupId_userId: { groupId, userId: user.id } },
  });
  // メンバーでなければ、グループがあるかどうかも教えない
  if (!membership) return c.json(NOT_FOUND, 404);

  const page = postPageSchema.safeParse({
    cursor: c.req.query("cursor"),
    limit: c.req.query("limit"),
  });
  if (!page.success) {
    return c.json({ error: firstError(page.error) }, 400);
  }

  return c.json(
    await listPosts(
      { postGroups: { some: { groupId } } },
      { date: c.req.query("date"), month: c.req.query("month") },
      page.data,
    ),
  );
});
