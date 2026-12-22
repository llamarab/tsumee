import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // packages/shared は TypeScript のまま(ビルドしていない)なので、Next.js にビルドしてもらう。
  // web は DB に触らないので、@tsumee/db(Prisma)は使わない
  transpilePackages: ["@tsumee/shared"],
  // E2E テストでは、普段の開発(.next/dev)とぶつからないよう、別のフォルダにビルドする(e2e/env.ts)
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  // 本番(Docker)用に、動かすのに要るファイルだけを .next/standalone にまとめる(apps/web/Dockerfile)。
  // モノレポなので、packages/shared などリポジトリ全体から要るファイルを探すよう、ルートを伝える
  output: "standalone",
  outputFileTracingRoot: path.join(import.meta.dirname, "../.."),
};

export default nextConfig;
