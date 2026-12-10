import type { MetadataRoute } from "next";

// 検索エンジン向けの案内(/robots.txt)。
// ほかのページはログインしないと見られないので、検索結果に載せるのは LP・ログイン・利用規約・プライバシーポリシーだけにする。
// ("/$" は「/ だけ」の意味。"/" だと、/ で始まるすべてのページになってしまう)
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      // "/login$" にして、認証コード入力など途中の画面(/login/verify など)は載せない
      allow: ["/$", "/login$", "/terms$", "/privacy$"],
      disallow: "/",
    },
  };
}
