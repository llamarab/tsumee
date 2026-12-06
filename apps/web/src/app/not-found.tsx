import { pageTitleText } from "@/lib/textStyles";
import type { Metadata } from "next";
import Link from "next/link";
import PageContainer from "@/components/PageContainer";
import { Button } from "@/components/ui/button";

// 見つからないときのページ(404)。次のときに出る
// - 存在しない URL を開いたとき
// - ページの中で notFound() を呼んだとき(見る権限のない投稿・グループなど。あるかどうかも教えない)
// レイアウトの中に出るので、サイドバーはそのまま使える
// タブの文字は「ページが見つかりません | サイト名」になる(レイアウトの template)
export const metadata: Metadata = { title: "ページが見つかりません" };

export default function NotFound() {
  return (
    <PageContainer size="narrow" className="text-center">
      <h1 className={pageTitleText}>ページが見つかりません</h1>
      <p className="mt-3 text-sm text-muted-foreground">
        URL が間違っているか、削除された可能性があります。
      </p>
      <Button asChild className="mt-6">
        {/* ログイン中なら、トップ(/)から /home に移る */}
        <Link href="/">トップへ戻る</Link>
      </Button>
    </PageContainer>
  );
}
