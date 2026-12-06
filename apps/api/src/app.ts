import { Hono } from "hono";
import { requestId, type RequestIdVariables } from "hono/request-id";
import type { AuthEnv } from "./auth";
import { handleError, requestLog } from "./requestLog";
import { auth } from "./routes/auth";
import { groups } from "./routes/groups";
import { invites } from "./routes/invites";
import { me } from "./routes/me";
import { posts } from "./routes/posts";
import { users } from "./routes/users";

// API の本体(ルートの定義)。サーバーの起動は index.ts で行う。
// テストでは、サーバーを起動せずに app.request() で直接呼び出せる
export const app = new Hono<{ Variables: AuthEnv["Variables"] & RequestIdVariables }>();

// リクエストごとに ID を振る(レスポンスの X-Request-Id にも入る)。同じリクエストのログには同じ ID が付く
app.use(requestId());
// リクエストが終わるたびに、1行のログを出す(requestLog.ts)
app.use(requestLog);

// 動いているかの確認用
app.get("/health", (c) => c.json({ ok: true }));

// ログイン・ログアウト(/auth/login など)
app.route("/auth", auth);

// ログイン中のユーザー(/me、/me/groups、/me/settings)
app.route("/me", me);

// 投稿(/posts、/posts/:uuid など)
app.route("/posts", posts);

// グループ(/groups、/groups/:id、/groups/:id/members など)
app.route("/groups", groups);

// ほかのユーザー(/users/:id/avatar)
app.route("/users", users);

// 招待コード(/invites/:code、/invites/:code/join)
app.route("/invites", invites);

// 想定していないエラーは、中身を見せずに 500 を返す(詳しい内容はサーバーのログに出す)
app.onError(handleError);

app.notFound((c) => c.json({ error: "見つかりません" }, 404));
