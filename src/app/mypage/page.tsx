import { getCurrentUser } from "@/lib/session";
import { logoutAction } from "@/app/logout/actions";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default async function MyPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <main className="max-w-[400px] mx-auto my-10">
      <h1>マイページ</h1>
      <nav>
        <Link href="/home">ホーム</Link>
      </nav>
      <p>ようこそ、{user.username} さん</p>
      <p>メールアドレス: {user.email}</p>

      <form action={logoutAction}>
        <Button type="submit" variant="outline">
          ログアウト
        </Button>
      </form>
    </main>
  );
}
