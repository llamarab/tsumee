import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect, notFound } from "next/navigation";
import DeleteGroupForm from "./DeleteGroupForm";
import LeaveGroupButton from "./LeaveGroupButton";
import AdminRoleButton from "./AdminRoleButton";
import RemoveMemberButton from "./RemoveMemberButton";
import MembersDialog from "./MembersDialog";
import InviteButton from "./InviteButton";
import { HugeiconsIcon } from "@hugeicons/react";
import { Settings02Icon } from "@hugeicons/core-free-icons";
import PostList from "./PostList";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import PageContainer from "@/components/PageContainer";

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

  // 招待コードは管理者だけが見られる
  const isAdmin = membership.role === "admin";
  const inviteCode = isAdmin
    ? await prisma.inviteCode.findUnique({ where: { groupId } })
    : null;

  const posts = await prisma.post.findMany({
    where: { postGroups: { some: { groupId } } },
    orderBy: { createdAt: "desc" },
    include: { author: true, _count: { select: { postGroups: true } } },
  });

  const soloPostsCount = posts.filter((p) => p._count.postGroups <= 1).length;

  // 作成者(グループを作った人)は管理者とは別の役割として扱う。
  // 作成者のメンバー情報の role も "admin" なので、管理者ができる操作はすべて作成者もできる
  const isOwner = membership.group.createdBy === user.id;

  return (
    <PageContainer size="wide">
      <h1>{membership.group.name}</h1>
      {/*
        説明の長さや有無で下の投稿一覧の位置がずれないよう、常に1行分の高さにする。
        長い説明は「…」で省略し、マウスを乗せると全文が出る
      */}
      <p
        className="h-[1lh] truncate text-muted-foreground"
        title={membership.group.description ?? undefined}
      >
        {membership.group.description}
      </p>

      {/* グループの操作はボタン1行にまとめ、中身はそれぞれダイアログで開く */}
      <div className="mt-3 flex flex-wrap gap-2">
        <MembersDialog count={members.length}>
          <ul className="divide-y divide-border">
            {members.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center gap-2 py-3">
                <span className="mr-auto text-base">
                  {m.user.username}
                  <span className="ml-1 text-sm text-muted-foreground">
                    {m.userId === membership.group.createdBy
                      ? "(作成者)"
                      : m.role === "admin" && "(管理者)"}
                  </span>
                </span>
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
        </MembersDialog>

        {isAdmin && (
          <InviteButton groupId={groupId} initialCode={inviteCode?.code ?? null} />
        )}

        {isAdmin && (
          <Button variant="outline" asChild>
            <Link href={`/groups/${groupId}/edit`}>
              <HugeiconsIcon icon={Settings02Icon} />
              グループを編集
            </Link>
          </Button>
        )}
      </div>


      <PostList
        view={user.postListView}
        posts={posts.map((post) => ({
          uuid: post.uuid,
          title: post.title,
          authorName: post.author.username,
          createdAt: post.createdAt,
        }))}
      />

      {/* 作成者はグループを抜けられない。削除は作成者のみ可能 */}
      {isOwner ? (
        <DeleteGroupForm
          groupId={groupId}
          groupName={membership.group.name}
          soloPostsCount={soloPostsCount}
          memberCount={members.length}
        />
      ) : (
        <LeaveGroupButton groupId={groupId} groupName={membership.group.name} />
      )}
    </PageContainer>
  );
}
