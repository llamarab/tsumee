import { describe, expect, it } from "vitest";
import { app } from "./app";

// サーバーを起動せずに、app.request() で API を呼び出してテストする。
// ここでは DB を使わない(DB に問い合わせる前に結果が決まる)ケースだけを確かめる

describe("GET /health", () => {
  it("200 で { ok: true } を返す", async () => {
    const res = await app.request("/health");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
  });
});

describe("GET /me", () => {
  it("Cookie が無ければ 401", async () => {
    const res = await app.request("/me");
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "ログインしてください" });
  });

  it("形がおかしいセッションの Cookie なら 401(DB には問い合わせない)", async () => {
    const res = await app.request("/me", { headers: { cookie: "session=abc" } });
    expect(res.status).toBe(401);
  });
});

// 本文(JSON)を付けて POST する
function post(path: string, body: unknown) {
  return app.request(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("POST /auth/signup", () => {
  const valid = { username: "taro", email: "taro@example.com", password: "password123" };

  it("パスワードが短ければ 400 と zod のエラー文", async () => {
    const res = await post("/auth/signup", { ...valid, password: "abc" });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "パスワードは8文字以上にしてください" });
  });

  it("メールの形式が違えば 400", async () => {
    const res = await post("/auth/signup", { ...valid, email: "taro" });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "メールアドレスの形式が正しくありません" });
  });

  it("本文が JSON でなければ 400", async () => {
    const res = await post("/auth/signup", "not json");
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "入力内容が正しくありません" });
  });
});

describe("POST /auth/login", () => {
  it("空なら 400(形式や長さのルールは見せない)", async () => {
    const res = await post("/auth/login", { email: "", password: "" });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "メールアドレスとパスワードを入力してください" });
  });
});

describe("POST /auth/logout", () => {
  it("ログインしていなくても 204(DB には問い合わせない)", async () => {
    const res = await app.request("/auth/logout", { method: "POST" });
    expect(res.status).toBe(204);
  });
});

describe("ログインが必要な API", () => {
  it.each([
    ["GET", "/me/groups"],
    ["GET", "/posts?author=me"],
    ["GET", "/posts/0d649bc1-4786-46f2-aaf3-4dada82b443d"],
    ["POST", "/posts"],
    ["PATCH", "/posts/0d649bc1-4786-46f2-aaf3-4dada82b443d"],
    ["PUT", "/posts/0d649bc1-4786-46f2-aaf3-4dada82b443d/groups"],
    ["DELETE", "/posts/0d649bc1-4786-46f2-aaf3-4dada82b443d"],
    ["DELETE", "/posts/0d649bc1-4786-46f2-aaf3-4dada82b443d/groups"],
    ["GET", "/groups/1/posts"],
    ["PATCH", "/me/settings"],
    ["POST", "/groups"],
    ["GET", "/groups/1"],
    ["PATCH", "/groups/1"],
    ["DELETE", "/groups/1"],
    ["DELETE", "/groups/1/members/me"],
    ["DELETE", "/groups/1/members/2"],
    ["PATCH", "/groups/1/members/2"],
    ["POST", "/groups/1/invite-code"],
    ["GET", "/invites/0123456789abcdef"],
    ["POST", "/invites/0123456789abcdef/join"],
  ])("%s %s はログインしていなければ 401", async (method, path) => {
    const res = await app.request(path, { method });
    expect(res.status).toBe(401);
  });
});

describe("存在しないパス", () => {
  it("404 を返す", async () => {
    const res = await app.request("/nothing");
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "見つかりません" });
  });
});
