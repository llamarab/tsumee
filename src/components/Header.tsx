import { getCurrentUser } from "@/lib/session";
import Link from "next/link";
import UserMenu from "./UserMenu";

export default async function Header() {
  const user = await getCurrentUser();

  if (!user) {
    return null;
  }

  return (
    <header
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "12px 24px",
        borderBottom: "1px solid #eee",
      }}
    >
      <Link href="/home" style={{ textDecoration: "none", color: "inherit", fontWeight: "bold" }}>
        ホームへ
      </Link>
      <UserMenu username={user.username} />
    </header>
  );
}