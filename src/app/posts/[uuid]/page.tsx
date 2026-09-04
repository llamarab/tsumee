import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { canManagePost } from "@/lib/permissions";
import { deletePost } from "./actions";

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
    include: { author: true },
  });

  if (!post) {
    notFound();
  }

  const membership = await prisma.groupMembership.findUnique({
    where: { groupId_userId: { groupId: post.groupId, userId: user.id } },
  });

  if (!membership) {
    notFound();
  }

  const canManage = await canManagePost(user.id, post);

  return (
    <main style={{ maxWidth: 600, margin: "40px auto" }}>
      <h1>{post.title}</h1>
      <p>投稿者: {post.author.username}</p>
      <div style={{ whiteSpace: "pre-wrap" }}>{post.body}</div>

      {canManage && (
        <div style={{ marginTop: 20 }}>
          <Link href={`/posts/${uuid}/edit`}>編集する</Link>
          <form action={deletePost}>
            <input type="hidden" name="uuid" value={uuid} />
            <button type="submit">削除する</button>
          </form>
        </div>
      )}
    </main>
  );
}