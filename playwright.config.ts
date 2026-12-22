import { defineConfig, devices } from "@playwright/test";
import { E2E_API_PORT, E2E_WEB_PORT, e2eEnv } from "./e2e/env";

// E2E テスト(Playwright)の設定。npm run test:e2e で動かす。
// テスト用の API と web を自動で起動し、本物のブラウザ(Chromium)で画面を操作して確かめる。
// DB はローカル MySQL のテスト専用の DB(e2e/env.ts)を使う
export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/global-setup.ts",
  // 1つのテストにかける時間の上限
  timeout: 30_000,
  // テストはそれぞれ自分のユーザーを作るので、同時に動かしてもぶつからない
  fullyParallel: true,
  // CI では、うっかり残した test.only で落とす
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: `http://localhost:${E2E_WEB_PORT}`,
    // 失敗したときだけ、操作の記録(トレース)を残す。npx playwright show-trace で見られる
    trace: "retain-on-failure",
    locale: "ja-JP",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "npm run start -w @tsumee/api",
      url: `http://127.0.0.1:${E2E_API_PORT}/health`,
      env: e2eEnv,
      reuseExistingServer: false,
      stdout: "ignore",
    },
    {
      // 本番に近い形で試すため、ビルドしてから起動する(Next.js のドキュメントのおすすめ)
      command: `npm run build -w @tsumee/web && npm run start -w @tsumee/web -- -p ${E2E_WEB_PORT}`,
      url: `http://localhost:${E2E_WEB_PORT}/login`,
      env: e2eEnv,
      reuseExistingServer: false,
      // ビルドに時間がかかるので長めに待つ
      timeout: 180_000,
      stdout: "ignore",
    },
  ],
});
