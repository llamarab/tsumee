import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect, notFound } from "next/navigation";
import { parseParam, postUuidParam } from "@noname/shared/validation";
import { getAdminGroupsForPost } from "@/lib/permissions";
import PostActionsMenu from "./PostActionsMenu";
import { cn } from "cn";
import { articleBodyText, articleTitleText } from "@/lib/articleStyles";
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
  // URL の uuid の形がおかしければ、DB に問い合わせずに「見つかりません」にする
  if (parseParam(postUuidParam, uuid) === null) {
    notFound();
  }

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
    // 上の余白を広めにとって、全体を少し下げている(グループページと同じ)
    <PageContainer size="wide" className="mt-20">
      {/* タイトルが長くて折り返しても、メニューは1行目の右端に残す */}
      <div className="flex items-start justify-between gap-2">
        {/* py-1 で、タイトルの1行目をメニューのボタン(高さ36px)の真ん中にそろえる */}
        <h1 className={cn(articleTitleText, "min-w-0 break-words py-1")}>
          {post.title}
        </h1>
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
      <div className={cn(articleBodyText, "mt-4")}>{post.body}</div>

      {/*
        右下に投稿者(名前だけ、薄い文字)。
        自分にしか見えない(どのグループにも載っていない)投稿は、その右に鍵マークを付ける
      */}
      <div className="mt-8 flex items-center justify-end gap-2 text-sm text-muted-foreground">
        <span className="min-w-0 truncate">{post.author.username}</span>
        {isOrphaned && (
          <span
            role="img"
            aria-label="非公開(自分にしか見えません)"
            title="非公開(自分にしか見えません)"
            className="inline-flex shrink-0"
          >
            <PadlockIcon />
          </span>
        )}
      </div>
    </PageContainer>
  );
}

// 非公開の投稿に付ける鍵マーク。
// Unicons の padlock(Apache License 2.0, https://github.com/Iconscout/unicons)
function PadlockIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="size-4">
      <path d="M17 9V7c0-2.8-2.2-5-5-5S7 4.2 7 7v2c-1.7 0-3 1.3-3 3v7c0 1.7 1.3 3 3 3h10c1.7 0 3-1.3 3-3v-7c0-1.7-1.3-3-3-3M9 7c0-1.7 1.3-3 3-3s3 1.3 3 3v2H9zm4.1 8.5l-.1.1V17c0 .6-.4 1-1 1s-1-.4-1-1v-1.4c-.6-.6-.7-1.5-.1-2.1s1.5-.7 2.1-.1c.6.5.7 1.5.1 2.1" />
    </svg>
  );
}
