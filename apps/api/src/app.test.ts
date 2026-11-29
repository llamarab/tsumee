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

describe("存在しないパス", () => {
  it("404 を返す", async () => {
    const res = await app.request("/nothing");
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "見つかりません" });
  });
});
