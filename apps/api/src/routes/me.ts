import { Hono } from "hono";
import { firstError, updateSettingsSchema } from "@noname/shared/validation";
import { requireLogin, type AuthEnv } from "../auth";
import { readJson } from "../http";
import { listMyGroups, updateSettings } from "../services/meService";

// ログイン中のユーザー自身の API(Controller。すべてログインが必要)。
// 処理の中身は services/meService.ts
export const me = new Hono<AuthEnv>();
me.use("*", requireLogin);

// ログイン中のユーザー(ログインのチェックで取り出したものをそのまま返すので、Service は使わない)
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
  const groups = await listMyGroups(user.id);
  return c.json(groups.map((g) => ({ ...g, id: Number(g.id) })));
});

// 設定の変更(投稿一覧の表示方法、投稿先なしで投稿するときの確認ダイアログ)。変える項目だけを送る
me.patch("/settings", async (c) => {
  const user = c.get("user");
  const parsed = updateSettingsSchema.safeParse(await readJson(c));
  if (!parsed.success) {
    return c.json({ error: firstError(parsed.error) }, 400);
  }

  await updateSettings(user.id, parsed.data);
  return c.body(null, 204);
});
