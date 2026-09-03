import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect, notFound } from "next/navigation";
import { joinGroup } from "./actions";

export default async function JoinPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const { code } = await params;

  const invite = await prisma.inviteCode.findUnique({
    where: { code },
    include: { group: true },
  });

  if (!invite) {
    notFound();
  }

  if (invite.expiresAt && invite.expiresAt < new Date()) {
    return (
      <main style={{ maxWidth: 400, margin: "40px auto" }}>
        <p>この招待コードは有効期限が切れています</p>
      </main>
    );
  }

  if (invite.maxUses !== null && invite.useCount >= invite.maxUses) {
    return (
      <main style={{ maxWidth: 400, margin: "40px auto" }}>
        <p>この招待コードは使用回数の上限に達しています</p>
      </main>
    );
  }

  const existingMembership = await prisma.groupMembership.findUnique({
    where: { groupId_userId: { groupId: invite.groupId, userId: user.id } },
  });

  if (existingMembership) {
    redirect(`/groups/${invite.groupId}`);
  }

  return (
    <main style={{ maxWidth: 400, margin: "40px auto" }}>
      <h1>{invite.group.name}に参加しますか?</h1>
      <p>{invite.group.description}</p>
      <form action={joinGroup}>
        <input type="hidden" name="code" value={code} />
        <button type="submit">参加する</button>
      </form>
    </main>
  );
}