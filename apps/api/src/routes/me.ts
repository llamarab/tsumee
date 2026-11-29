import { Hono } from "hono";
import { prisma } from "@noname/db";
import { requireLogin, type AuthEnv } from "../auth";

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

// 参加しているグループ(投稿先を選ぶときなどに使う)。参加した順
me.get("/groups", async (c) => {
  const user = c.get("user");
  const memberships = await prisma.groupMembership.findMany({
    where: { userId: user.id },
    include: { group: { select: { id: true, name: true } } },
    orderBy: { id: "asc" },
  });
  return c.json(memberships.map((m) => ({ id: Number(m.group.id), name: m.group.name })));
});
