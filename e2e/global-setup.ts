// テストの前に1回だけ動く。テスト専用の DB を作り、最新のテーブルの形にする(マイグレーション)。
// テストのデータは毎回新しいメールアドレスで作るので、前回のデータは消さなくてよい
import { execSync } from "node:child_process";
import { e2eEnv } from "./env";

export default function globalSetup() {
  execSync("npm run migrate:deploy -w @noname/db", {
    stdio: "inherit",
    env: { ...process.env, ...e2eEnv },
  });
}
