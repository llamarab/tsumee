import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // packages/shared は TypeScript のまま(ビルドしていない)なので、Next.js にビルドしてもらう。
  // web は DB に触らないので、@noname/db(Prisma)は使わない
  transpilePackages: ["@noname/shared"],
  // E2E テストでは、普段の開発(.next/dev)とぶつからないよう、別のフォルダにビルドする(e2e/env.ts)
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
};

export default nextConfig;
