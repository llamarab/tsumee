import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // packages/shared は TypeScript のまま(ビルドしていない)なので、Next.js にビルドしてもらう。
  // web は DB に触らないので、@noname/db(Prisma)は使わない
  transpilePackages: ["@noname/shared"],
};

export default nextConfig;
