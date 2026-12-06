import { pageTitleText } from "@/lib/textStyles";
import Link from "next/link";
import PageContainer from "@/components/PageContainer";
import { Button } from "@/components/ui/button";
import { withNext } from "@/lib/nextPath";

/** ログインの手続きが見つからない(終わった・やり直した・期限切れ)ときに出す画面 */
export default function LoginStepMissing({ title, next }: { title: string; next: string | null }) {
  return (
    <PageContainer size="narrow">
      <h1 className={pageTitleText}>{title}</h1>
      <p className="mt-2 mb-4 text-center text-sm">
        期限が切れました。
        <br />
        もう一度ログインしてください。
      </p>
      <Button asChild className="w-full">
        <Link href={withNext("/login", next)}>ログインへ</Link>
      </Button>
    </PageContainer>
  );
}
