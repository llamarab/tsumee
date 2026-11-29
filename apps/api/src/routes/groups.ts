import { Hono } from "hono";
import { prisma } from "@noname/db";
import { groupIdParam, parseParam } from "@noname/shared/validation";
import { requireLogin, type AuthEnv } from "../auth";
import { listPosts } from "../postList";

// グループの API(すべてログインが必要)。
// 今は投稿一覧だけ。グループの操作(作成・変更・メンバーなど)は段階4で移す
export const groups = new Hono<AuthEnv>();
groups.use("*", requireLogin);

// グループの投稿一覧(?date= / ?month= で期間を絞る)。メンバーだけが見られる
groups.get("/:id/posts", async (c) => {
  const user = c.get("user");
  const groupId = parseParam(groupIdParam, c.req.param("id"));
  if (groupId === null) {
    return c.json({ error: "見つかりません" }, 404);
  }

  const membership = await prisma.groupMembership.findUnique({
    where: { groupId_userId: { groupId, userId: user.id } },
  });
  // メンバーでなければ、グループがあるかどうかも教えない
  if (!membership) {
    return c.json({ error: "見つかりません" }, 404);
  }

  return c.json(
    await listPosts(
      { postGroups: { some: { groupId } } },
      { date: c.req.query("date"), month: c.req.query("month") }
    )
  );
});
