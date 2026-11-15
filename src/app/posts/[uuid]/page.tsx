import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { canManagePost } from "@/lib/permissions";
import { Button } from "@/components/ui/button";
import DeletePostButton from "./DeletePostButton";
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

  const canManage = await canManagePost(user.id, post);    
  const isAuthor = post.authorId === user.id;

  return (
    <PageContainer size="wide">
      <h1 className="font-article">{post.title}</h1>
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

      {canManage && (
        <div className="mt-5 flex gap-2">
          {/* asChild で中身は <Link> のまま、見た目だけボタンにする */}
          <Button variant="outline" asChild>
            <Link href={`/posts/${uuid}/edit`}>編集する</Link>
          </Button>
          {isAuthor && (
            <Button variant="outline" asChild>
              <Link href={`/posts/${uuid}/visibility`}>公開範囲を変更</Link>
            </Button>
          )}
          <DeletePostButton uuid={uuid} title={post.title} />
        </div>
      )}
    </PageContainer>
  );
}
