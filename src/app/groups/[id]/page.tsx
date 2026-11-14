import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect, notFound } from "next/navigation";
import { createInviteCode } from "./actions";
import DeleteGroupForm from "./DeleteGroupForm";
import LeaveGroupButton from "./LeaveGroupButton";
import AdminRoleButton from "./AdminRoleButton";
import RemoveMemberButton from "./RemoveMemberButton";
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
    where: { postGroups: { some: { groupId } } },
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { postGroups: true } } },
  });

  const soloPostsCount = posts.filter((p) => p._count.postGroups <= 1).length;

  // 作成者(グループを作った人)は管理者とは別の役割として扱う。
  // 作成者のメンバー情報の role も "admin" なので、管理者ができる操作はすべて作成者もできる
  const isOwner = membership.group.createdBy === user.id;

  return (
    <main className="max-w-125 mx-auto my-10">
      <h1>{membership.group.name}</h1>
      <p>{membership.group.description}</p>
      {membership.role === "admin" && (
        <Link href={`/groups/${groupId}/edit`}>グループを編集</Link>
      )}

      <h2>メンバー</h2>
      <ul>
        {members.map((m) => (
          <li key={m.id}>
            {m.user.username}
            {m.userId === membership.group.createdBy
              ? "(作成者)"
              : m.role === "admin" && "(管理者)"}
            {isOwner && m.userId !== user.id && (
              <AdminRoleButton
                groupId={groupId}
                userId={String(m.userId)}
                username={m.user.username}
                isAdmin={m.role === "admin"}
              />
            )}
            {membership.role === "admin" && m.role !== "admin" && m.userId !== user.id && (
              <RemoveMemberButton
                groupId={groupId}
                userId={String(m.userId)}
                username={m.user.username}
              />
            )}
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
      <ul>
        {posts.map((post) => (
          <li key={post.id}>
            <Link href={`/posts/${post.uuid}`}>{post.title}</Link>
          </li>
        ))}
      </ul>

      {/* 作成者はグループを抜けられない。削除は作成者のみ可能 */}
      {isOwner ? (
        <DeleteGroupForm
          groupId={groupId}
          groupName={membership.group.name}
          soloPostsCount={soloPostsCount}
        />
      ) : (
        <LeaveGroupButton groupId={groupId} groupName={membership.group.name} />
      )}
    </main>
  );
}
