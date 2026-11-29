import { defineConfig } from "vitest/config";

// テスト(vitest)の設定。src の中の *.test.ts を全部実行する
export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
  },
});
