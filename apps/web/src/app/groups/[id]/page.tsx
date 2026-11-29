import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect, notFound } from "next/navigation";
import { parseParam, groupIdParam } from "@noname/shared/validation";
import LeaveGroupButton from "./LeaveGroupButton";
import AdminRoleButton from "./AdminRoleButton";
import RemoveMemberButton from "./RemoveMemberButton";
import GroupMenu from "./GroupMenu";
import PostList from "@/components/PostList";
import PageContainer from "@/components/PageContainer";
import { loadPostPeriod } from "@/lib/postDates";

export default async function GroupDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const { id } = await params;
  // URL の ID がおかしければ、DB に問い合わせずに「見つかりません」にする
  const groupId = parseParam(groupIdParam, id);
  if (groupId === null) {
    notFound();
  }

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

  const isAdmin = membership.role === "admin";
  // 招待リンクはメンバーなら誰でもコピーできる(1グループ1つなので、誰が押しても同じリンク)
  const inviteCode = await prisma.inviteCode.findUnique({ where: { groupId } });

  // 投稿は最初は日付ごと(今日)に表示する。?date=all ですべて、?month= で月ごとになる
  const { posts, period } = await loadPostPeriod({
    where: { postGroups: { some: { groupId } } },
    basePath: `/groups/${groupId}`,
    searchParams: await searchParams,
    defaultMode: "day",
  });

  // 作成者(グループを作った人)は管理者とは別の役割として扱う。
  // 作成者のメンバー情報の role も "admin" なので、管理者ができる操作はすべて作成者もできる
  const isOwner = membership.group.createdBy === user.id;

  return (
    // 上の余白を広めにとって、全体を少し下げている
    <PageContainer size="list" className="mt-20">
      {/*
        左にグループ名と説明をまとめ、右にランチャー(メンバー・招待・編集)を置く。
        ランチャーのボタンの高さで、グループ名と説明の間が開かないようにするため
      */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          {/* グループ名はほかの文字より少し大きくする */}
          <h1 className="break-words text-xl/snug">{membership.group.name}</h1>
          {/*
            説明の長さや有無で下の投稿一覧の位置がずれないよう、常に1行分の高さにする。
            長い説明は「…」で省略し、マウスを乗せると全文が出る
          */}
          <p
            className="h-[1lh] truncate text-sm text-muted-foreground"
            title={membership.group.description ?? undefined}
          >
            {membership.group.description}
          </p>
        </div>
        <GroupMenu
          groupId={groupId}
          inviteCode={inviteCode?.code ?? null}
          isAdmin={isAdmin}
          memberCount={members.length}
          memberList={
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
                  {isAdmin && m.role !== "admin" && m.userId !== user.id && (
                    <RemoveMemberButton
                      groupId={groupId}
                      userId={String(m.userId)}
                      username={m.user.username}
                    />
                  )}
                </li>
              ))}
            </ul>
          }
        />
      </div>

      <PostList
        view={user.postListView}
        period={period}
        posts={posts.map((post) => ({
          uuid: post.uuid,
          title: post.title,
          authorName: post.author.username,
          createdAt: post.createdAt,
        }))}
      />

      {/*
        作成者はグループを抜けられない(グループの削除は、編集ページの保存ボタンの横にある)
      */}
      {!isOwner && (
        <LeaveGroupButton groupId={groupId} groupName={membership.group.name} />
      )}
    </PageContainer>
  );
}
