import { Hono } from "hono";
import { prisma } from "@noname/db";
import { firstError, updateSettingsSchema } from "@noname/shared/validation";
import { requireLogin, type AuthEnv } from "../auth";
import { readJson } from "../http";

// ログイン中のユーザー自身の情報(すべてログインが必要)
export const me = new Hono<AuthEnv>();
me.use("*", requireLogin);

// ログイン中のユーザー
me.get("/", (c) => {
  const user = c.get("user");
  // パスワードのハッシュなどは返さない。
  // id は BigInt で、JSON にそのままでは入らないので文字列にする
  return c.json({
    id: user.id.toString(),
    username: user.username,
    email: user.email,
    postListView: user.postListView,
    confirmPrivatePost: user.confirmPrivatePost,
  });
});

// 参加しているグループ(参加した順)。
// 投稿先を選ぶとき・サイドバーで使う。サイドバーのアイコン用に、メンバーの名前(参加した順)も返す
me.get("/groups", async (c) => {
  const user = c.get("user");
  const memberships = await prisma.groupMembership.findMany({
    where: { userId: user.id },
    include: {
      group: {
        select: {
          id: true,
          name: true,
          memberships: {
            select: { user: { select: { username: true } } },
            orderBy: { id: "asc" },
          },
        },
      },
    },
    orderBy: { id: "asc" },
  });
  return c.json(
    memberships.map((m) => ({
      id: Number(m.group.id),
      name: m.group.name,
      memberNames: m.group.memberships.map((mem) => mem.user.username),
    })),
  );
});

// 設定の変更(投稿一覧の表示方法、投稿先なしで投稿するときの確認ダイアログ)。変える項目だけを送る
me.patch("/settings", async (c) => {
  const user = c.get("user");
  const parsed = updateSettingsSchema.safeParse(await readJson(c));
  if (!parsed.success) {
    return c.json({ error: firstError(parsed.error) }, 400);
  }

  await prisma.user.update({ where: { id: user.id }, data: parsed.data });
  return c.body(null, 204);
});
