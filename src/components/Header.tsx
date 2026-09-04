import { getCurrentUser } from "@/lib/session";
import Link from "next/link";

export default async function Header() {
  const user = await getCurrentUser();

  if (!user) {
    return null;
  }

  return (
    <header style={{ padding: "12px 20px", borderBottom: "1px solid #ccc" }}>
      <Link href="/home">ホームへ</Link>
    </header>
  );
}