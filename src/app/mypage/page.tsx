import { getCurrentUser } from "@/lib/session";
import { logoutUser } from "@/app/logout/actions";
import { redirect } from "next/navigation";

export default async function MyPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  return (
    <main style={{ maxWidth: 400, margin: "40px auto" }}>
      <h1>マイページ</h1>
      <p>ようこそ、{user.username} さん</p>
      <p>メールアドレス: {user.email}</p>

      <form action={logoutUser}>
        <button type="submit">ログアウト</button>
      </form>
    </main>
  );
}