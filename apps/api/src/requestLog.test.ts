import { afterEach, describe, expect, it, vi } from "vitest";
import { Hono } from "hono";
import { requestId } from "hono/request-id";
import { logger } from "./logger";
import { handleError, requestLog, type LogEnv } from "./requestLog";
import { app } from "./app";

// ログが正しく出るかを確かめる。テストのときは画面にはログを出さない(logger.ts)ので、
// logger の関数を見張って(spyOn)、何が渡されたかを調べる

// app.ts と同じミドルウェアを付けた、テスト用の小さな API
function testApp() {
  const t = new Hono<LogEnv>();
  t.use(requestId());
  t.use(requestLog);
  t.get("/ok", (c) => c.json({ ok: true }));
  t.get("/boom", () => {
    throw new Error("こわれた");
  });
  t.onError(handleError);
  return t;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("リクエストのログ", () => {
  it("成功したら info で、メソッド・パス・結果・時間・リクエスト ID を出す", async () => {
    const log = vi.spyOn(logger, "log");
    const res = await testApp().request("/ok?q=ひみつ");

    const requestIdHeader = res.headers.get("X-Request-Id");
    expect(requestIdHeader).toBeTruthy();
    expect(log).toHaveBeenCalledWith(
      "info",
      expect.stringMatching(/^GET \/ok 200 \d+ms$/),
      expect.objectContaining({
        method: "GET",
        path: "/ok",
        status: 200,
        requestId: requestIdHeader,
      }),
    );
    // クエリ文字列(検索の言葉など)は出さない
    expect(JSON.stringify(log.mock.calls)).not.toContain("ひみつ");
  });

  it("400 台は warn にする(本物の API: ログインしていないと 401)", async () => {
    const log = vi.spyOn(logger, "log");
    const res = await app.request("/me");

    expect(res.status).toBe(401);
    expect(log).toHaveBeenCalledWith(
      "warn",
      expect.stringMatching(/^GET \/me 401 /),
      expect.objectContaining({ status: 401 }),
    );
  });
});

describe("エラーのログ", () => {
  it("想定していないエラーは、エラーの文とスタックを error で出し、中身は見せずに 500 を返す", async () => {
    const error = vi.spyOn(logger, "error");
    const res = await testApp().request("/boom");

    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: "サーバーでエラーが発生しました" });
    expect(error).toHaveBeenCalledWith(
      "こわれた",
      expect.objectContaining({
        stack: expect.stringContaining("Error: こわれた"),
        path: "/boom",
        requestId: res.headers.get("X-Request-Id"),
      }),
    );
  });
});
