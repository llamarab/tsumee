import { Hono } from "hono";
import { requireLogin, type AuthEnv } from "./auth";
import { auth } from "./routes/auth";

// API の本体(ルートの定義)。サーバーの起動は index.ts で行う。
// テストでは、サーバーを起動せずに app.request() で直接呼び出せる
export const app = new Hono<AuthEnv>();

// 動いているかの確認用
app.get("/health", (c) => c.json({ ok: true }));

// 登録・ログイン・ログアウト(/auth/signup など)
app.route("/auth", auth);

// ログイン中のユーザー
app.get("/me", requireLogin, (c) => {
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

// 想定していないエラーは、中身を見せずに 500 を返す(詳しい内容はサーバーのログに出す)
app.onError((err, c) => {
  console.error(err);
  return c.json({ error: "サーバーでエラーが発生しました" }, 500);
});

app.notFound((c) => c.json({ error: "見つかりません" }, 404));
