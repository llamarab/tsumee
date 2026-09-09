import { getCurrentUser } from "@/lib/session";
import { logoutAction } from "@/app/logout/actions";
import { redirect } from "next/navigation";
import Link from "next/link";

export default async function MyPage() {
  const user = await getCurrentUser();
  
  if (!user) {
    redirect("/login");
  }

  return (
    <main style={{ maxWidth: 400, margin: "40px auto" }}>
      <h1>マイページ</h1>
      <nav>
        <Link href="/home">ホーム</Link> | <Link href="/groups">グループ一覧</Link>
      </nav>
      <p>ようこそ、{user.username} さん</p>
      <p>メールアドレス: {user.email}</p>

      <form action={logoutAction}>
        <button type="submit">ログアウト</button>
      </form>
    </main>
  );
}