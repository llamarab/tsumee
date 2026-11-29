import { defineConfig, env } from "prisma/config";

// Prisma CLI(generate / migrate)の設定。
// DATABASE_URL はルートの .env にあり、ルートの npm スクリプト(scripts/with-env.mjs)が読み込む。
// CI では ci.yml でダミーの値を入れている
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: env("DATABASE_URL"),
  },
});
