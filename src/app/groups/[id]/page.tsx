import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect, notFound } from "next/navigation";
import { createInviteCode, leaveGroup } from "./actions";
import DeleteGroupForm from "./DeleteGroupForm";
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

  const members = await prisma.groupMembership.findMany({
    where: { groupId },
    include: { user: true },
    orderBy: { id: "asc" },
  });

  const inviteCodes = await prisma.inviteCode.findMany({
    where: { groupId },
    orderBy: { id: "desc" },
  });

  const posts = await prisma.post.findMany({
    where: { groupId },
    orderBy: { createdAt: "desc" },
  });

  return (
    <main style={{ maxWidth: 500, margin: "40px auto" }}>
      <h1>{membership.group.name}</h1>
      <p>{membership.group.description}</p>
      <p>あなたの役割: {membership.role}</p>

      <h2>メンバー一覧</h2>
      <ul>
        {members.map((m) => (
          <li key={m.id}>
            {m.user.username}
            {m.role === "admin" && "(管理者)"}
          </li>
        ))}
      </ul>

      {membership.role === "admin" && (
        <form action={createInviteCode}>
          <input type="hidden" name="groupId" value={groupId} />
          <button type="submit">招待コードを発行する</button>
        </form>
      )}

      <h2>招待コード一覧</h2>
      <ul>
        {inviteCodes.map((invite) => (
          <li key={invite.id}>
            <Link href={`/join/${invite.code}`}>{invite.code}</Link>
            (使用回数: {invite.useCount})
          </li>
        ))}
      </ul>

      <h2>投稿一覧</h2>
      <Link href={`/groups/${groupId}/posts/new`}>+ 新しい投稿を書く</Link>
      <ul>
        {posts.map((post) => (
          <li key={post.id}>
            <Link href={`/posts/${post.uuid}`}>{post.title}</Link>
          </li>
        ))}
      </ul>

      {membership.role === "admin" ? (
        <DeleteGroupForm groupId={groupId} groupName={membership.group.name} />
      ) : (
        <form action={leaveGroup} style={{ marginTop: 20 }}>
          <input type="hidden" name="groupId" value={groupId} />
          <button type="submit">このグループを抜ける</button>
        </form>
      )}
    </main>
  );
}