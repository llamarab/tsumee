import Link from "next/link";
import PageContainer from "@/components/PageContainer";
import { Button } from "@/components/ui/button";
import { withNext } from "@/lib/nextPath";

/** ログインの手続きが見つからない(終わった・やり直した・期限切れ)ときに出す画面 */
export default function LoginStepMissing({ title, next }: { title: string; next: string | null }) {
  return (
    <PageContainer size="narrow">
      <h1>{title}</h1>
      <p className="mb-4">
        ログインの手続きが見つかりません。ログインが済んでいるか、期限が切れた可能性があります。
      </p>
      <Button asChild>
        <Link href={withNext("/login", next)}>ログインへ</Link>
      </Button>
    </PageContainer>
  );
}
