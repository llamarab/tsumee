import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect, notFound } from "next/navigation";
import { parseParam, inviteCodeParam } from "@noname/shared/validation";
import { joinGroup } from "./actions";
import { Button } from "@/components/ui/button";
import PageContainer from "@/components/PageContainer";
import { withNext } from "@/lib/nextPath";

export default async function JoinPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  // 招待コードの形がおかしければ、DB に問い合わせずに「見つかりません」にする
  if (parseParam(inviteCodeParam, code) === null) {
    notFound();
  }

  // Cookieはあるがセッションが切れている場合はproxyを通過してここに来るので、
  // ここでも戻り先を付けてログイン画面へ送る
  const user = await getCurrentUser();
  if (!user) {
    redirect(withNext("/login", `/join/${encodeURIComponent(code)}`));
  }

  const invite = await prisma.inviteCode.findUnique({
    where: { code },
    include: { group: true },
  });

  if (!invite) {
    notFound();
  }

  if (invite.expiresAt && invite.expiresAt < new Date()) {
    return (
      <PageContainer size="narrow">
        <p>この招待コードは有効期限が切れています</p>
      </PageContainer>
    );
  }

  if (invite.maxUses !== null && invite.useCount >= invite.maxUses) {
    return (
      <PageContainer size="narrow">
        <p>この招待コードは使用回数の上限に達しています</p>
      </PageContainer>
    );
  }

  const existingMembership = await prisma.groupMembership.findUnique({
    where: { groupId_userId: { groupId: invite.groupId, userId: user.id } },
  });

  if (existingMembership) {
    redirect(`/groups/${invite.groupId}`);
  }

  return (
    <PageContainer size="narrow">
      <h1>{invite.group.name}に参加しますか?</h1>
      <p>{invite.group.description}</p>
      <form action={joinGroup}>
        <input type="hidden" name="code" value={code} />
        <Button type="submit">参加する</Button>
      </form>
    </PageContainer>
  );
}
