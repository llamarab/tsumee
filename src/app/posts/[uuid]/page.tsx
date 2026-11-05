import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { canManagePost } from "@/lib/permissions";
import { deletePost, makePostPrivate } from "./actions";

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
    <main className="max-w-150 mx-auto my-10">
      <h1>{post.title}</h1>
      <p>投稿者: {post.author.username}</p>
      {isOrphaned ? (
        <p className="text-sm text-[#666]">
          (非公開の投稿です。あなたにしか見えません)
        </p>
      ) : (
        <p className="text-sm text-[#666]">
          投稿先: {post.postGroups.map((pg) => pg.group.name).join("・")}
        </p>
      )}
      <div className="whitespace-pre-wrap">{post.body}</div>

      {canManage && (
        <div className="mt-5">
          <Link href={`/posts/${uuid}/edit`}>編集する</Link>
          {isAuthor && !isOrphaned && (
            <form action={makePostPrivate}>
              <input type="hidden" name="uuid" value={uuid} />
              <button type="submit">非公開にする</button>
            </form>
          )}
          <form action={deletePost}>
            <input type="hidden" name="uuid" value={uuid} />
            <button type="submit">削除する</button>
          </form>
        </div>
      )}
    </main>
  );
}
