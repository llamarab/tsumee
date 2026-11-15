import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect, notFound } from "next/navigation";
import { joinGroup } from "./actions";
import { Button } from "@/components/ui/button";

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
      <main className="max-w-100 mx-auto my-10">
        <p>この招待コードは有効期限が切れています</p>
      </main>
    );
  }

  if (invite.maxUses !== null && invite.useCount >= invite.maxUses) {
    return (
      <main className="max-w-100 mx-auto my-10">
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
    <main className="max-w-100 mx-auto my-10">
      <h1>{invite.group.name}に参加しますか?</h1>
      <p>{invite.group.description}</p>
      <form action={joinGroup}>
        <input type="hidden" name="code" value={code} />
        <Button type="submit">参加する</Button>
      </form>
    </main>
  );
}
