import type { MetadataRoute } from "next";

// 検索エンジン向けの案内(/robots.txt)。
// ほかのページはログインしないと見られないので、検索結果に載せるのは LP・ログイン・新規登録だけにする。
// ("/$" は「/ だけ」の意味。"/" だと、/ で始まるすべてのページになってしまう)
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      // "/signup$" にして、登録の認証コード入力(/signup/verify)は載せない
      allow: ["/$", "/login", "/signup$"],
      disallow: "/",
    },
  };
}
