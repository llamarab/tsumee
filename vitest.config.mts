import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// テスト(vitest)の設定。今は DB を使わない関数(validation.ts など)のテストだけなので、
// ブラウザの環境(jsdom)や React のプラグインは入れていない
export default defineConfig({
  resolve: {
    // tsconfig.json の paths と同じく、@/ を src/ として読めるようにする
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    include: ["src/**/*.test.ts"],
  },
});
