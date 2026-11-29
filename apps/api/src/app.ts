import { Hono } from "hono";
import type { AuthEnv } from "./auth";
import { auth } from "./routes/auth";
import { groups } from "./routes/groups";
import { me } from "./routes/me";
import { posts } from "./routes/posts";

// API の本体(ルートの定義)。サーバーの起動は index.ts で行う。
// テストでは、サーバーを起動せずに app.request() で直接呼び出せる
export const app = new Hono<AuthEnv>();

// 動いているかの確認用
app.get("/health", (c) => c.json({ ok: true }));

// 登録・ログイン・ログアウト(/auth/signup など)
app.route("/auth", auth);

// ログイン中のユーザー(/me、/me/groups)
app.route("/me", me);

// 投稿(/posts、/posts/:uuid など)
app.route("/posts", posts);

// グループ(/groups/:id/posts)
app.route("/groups", groups);

// 想定していないエラーは、中身を見せずに 500 を返す(詳しい内容はサーバーのログに出す)
app.onError((err, c) => {
  console.error(err);
  return c.json({ error: "サーバーでエラーが発生しました" }, 500);
});

app.notFound((c) => c.json({ error: "見つかりません" }, 404));
