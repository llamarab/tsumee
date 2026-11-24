import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect, notFound } from "next/navigation";
import { getAdminGroupsForPost } from "@/lib/permissions";
import PostActionsMenu from "./PostActionsMenu";
import PageContainer from "@/components/PageContainer";

export default async function PostPage({
  params,
}: {
  params: Promise<{ uuid: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const { uuid } = await params;

  const post = await prisma.post.findUnique({
    where: { uuid },
    include: { author: true, postGroups: { include: { group: true } } },
  });

  if (!post) {
    notFound();
  }

  const isOrphaned = post.postGroups.length === 0;

  if (isOrphaned) {
    if (post.authorId !== user.id) {
      notFound();
    }
  } else {
    const groupIds = post.postGroups.map((pg) => pg.groupId);
    const membership = await prisma.groupMembership.findFirst({
      where: { groupId: { in: groupIds }, userId: user.id },
    });
    if (!membership) {
      notFound();
    }
  }

  const isAuthor = post.authorId === user.id;
  // 他人の投稿でも、自分が管理者のグループに載っていれば「グループから外す」ができる
  const adminGroups = isAuthor
    ? []
    : await getAdminGroupsForPost(user.id, post.id);
  // 投稿が今載っているグループの数(外したあと非公開になるかの判定に使う)
  const postGroupCount = post.postGroups.length;

  return (
    <PageContainer size="wide">
      {/* タイトルが長くて折り返しても、メニューは1行目の右端に残す */}
      <div className="flex items-start justify-between gap-2">
        <h1 className="font-article min-w-0 break-words">{post.title}</h1>
        {isAuthor ? (
          <PostActionsMenu mode="author" uuid={uuid} title={post.title} />
        ) : (
          adminGroups.length > 0 && (
            <PostActionsMenu
              mode="admin"
              uuid={uuid}
              title={post.title}
              groups={adminGroups.map((g) => ({ id: String(g.id), name: g.name }))}
              postGroupCount={postGroupCount}
            />
          )
        )}
      </div>
      <p>投稿者: {post.author.username}</p>
      {isOrphaned ? (
        <p className="text-sm text-muted-foreground">
          (非公開の投稿です。あなたにしか見えません)
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">
          投稿先: {post.postGroups.map((pg) => pg.group.name).join("・")}
        </p>
      )}
      <div className="whitespace-pre-wrap font-article">{post.body}</div>
    </PageContainer>
  );
}
