import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // packages/* は TypeScript のまま(ビルドしていない)なので、Next.js にビルドしてもらう
  transpilePackages: ["@noname/shared", "@noname/db"],
};

export default nextConfig;
