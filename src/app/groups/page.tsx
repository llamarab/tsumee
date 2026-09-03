import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";

export default async function GroupsPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const memberships = await prisma.groupMembership.findMany({
    where: { userId: user.id },
    include: { group: true },
  });

  return (
    <main style={{ maxWidth: 400, margin: "40px auto" }}>
      <h1>あなたのグループ</h1>
      <Link href="/groups/new">+ 新しいグループを作る</Link>
      <ul>
        {memberships.map((m) => (
          <li key={m.group.id}>
            {m.group.name}({m.role})
          </li>
        ))}
      </ul>
      <ul>
        {memberships.map((m) => (
          <li key={m.group.id}>
            <Link href={`/groups/${m.group.id}`}>{m.group.name}</Link>({m.role})
          </li>
        ))}
      </ul>
    </main>
  );
}