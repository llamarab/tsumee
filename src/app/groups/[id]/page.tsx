import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect, notFound } from "next/navigation";
import { createInviteCode } from "./actions";
import Link from "next/link";

export default async function GroupDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const { id } = await params;
  const groupId = Number(id);

  const membership = await prisma.groupMembership.findUnique({
    where: { groupId_userId: { groupId, userId: user.id } },
    include: { group: true },
  });

  if (!membership) {
    notFound();
  }

  const inviteCodes = await prisma.inviteCode.findMany({
    where: { groupId },
    orderBy: { id: "desc" },
  });

  return (
    <main style={{ maxWidth: 500, margin: "40px auto" }}>
      <h1>{membership.group.name}</h1>
      <p>{membership.group.description}</p>
      <p>あなたの役割: {membership.role}</p>

      {membership.role === "admin" && (
        <form action={createInviteCode}>
          <input type="hidden" name="groupId" value={groupId} />
          <button type="submit">招待コードを発行する</button>
        </form>
      )}

      <h2>招待コード一覧</h2>
      <ul>
        {inviteCodes.map((invite) => (
          <li key={invite.id}>{invite.code}</li>
        ))}
      </ul>

      <ul>
        {inviteCodes.map((invite) => (
          <li key={invite.id}>
            <Link href={`/join/${invite.code}`}>{invite.code}</Link>
            (使用回数: {invite.useCount})
          </li>
        ))}
      </ul>
    </main>
  );
}