import { Hono } from "hono";
import { prisma } from "@noname/db";
import { inviteCodeParam, parseParam } from "@noname/shared/validation";
import { requireLogin, type AuthEnv } from "../auth";

// 招待コードの API(すべてログインが必要)
export const invites = new Hono<AuthEnv>();
invites.use("*", requireLogin);

// 招待コードを探して、使えるかどうかを調べる
async function findInvite(code: string | null) {
  if (code === null) return null;
  return prisma.inviteCode.findUnique({ where: { code }, include: { group: true } });
}

// 使えない理由(使えるなら null)
function unusableReason(invite: {
  expiresAt: Date | null;
  maxUses: number | null;
  useCount: number;
}) {
  if (invite.expiresAt && invite.expiresAt < new Date()) return "expired" as const;
  if (invite.maxUses !== null && invite.useCount >= invite.maxUses) return "limit" as const;
  return null;
}

// 参加ページ用:グループ名・説明と、状態(参加できる・期限切れ・上限・もう参加している)
invites.get("/:code", async (c) => {
  const user = c.get("user");
  const invite = await findInvite(parseParam(inviteCodeParam, c.req.param("code")));
  if (!invite) return c.json({ error: "見つかりません" }, 404);

  const membership = await prisma.groupMembership.findUnique({
    where: { groupId_userId: { groupId: invite.groupId, userId: user.id } },
  });

  return c.json({
    groupId: Number(invite.groupId),
    groupName: invite.group.name,
    description: invite.group.description,
    status: membership ? "member" : (unusableReason(invite) ?? "ok"),
  });
});

// 招待コードで参加する(もう参加していれば何もしない)
invites.post("/:code/join", async (c) => {
  const user = c.get("user");
  const invite = await findInvite(parseParam(inviteCodeParam, c.req.param("code")));
  if (!invite) return c.json({ error: "無効な招待コードです" }, 404);

  const reason = unusableReason(invite);
  if (reason === "expired") {
    return c.json({ error: "この招待コードは有効期限が切れています" }, 400);
  }
  if (reason === "limit") {
    return c.json({ error: "この招待コードは使用回数の上限に達しています" }, 400);
  }

  await prisma.$transaction(async (tx) => {
    const existing = await tx.groupMembership.findUnique({
      where: { groupId_userId: { groupId: invite.groupId, userId: user.id } },
    });
    if (!existing) {
      await tx.groupMembership.create({
        data: { groupId: invite.groupId, userId: user.id, role: "member" },
      });
      await tx.inviteCode.update({
        where: { id: invite.id },
        data: { useCount: { increment: 1 } },
      });
    }
  });

  return c.json({ groupId: Number(invite.groupId) });
});
