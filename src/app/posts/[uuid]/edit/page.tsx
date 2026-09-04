import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect, notFound } from "next/navigation";
import EditPostForm from "./EditPostForm";

export default async function EditPostPage({
  params,
}: {
  params: Promise<{ uuid: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const { uuid } = await params;

  const post = await prisma.post.findUnique({ where: { uuid } });

  if (!post) {
    notFound();
  }

  const membership = await prisma.groupMembership.findUnique({
    where: { groupId_userId: { groupId: post.groupId, userId: user.id } },
  });

  if (!membership) {
    notFound();
  }

  if (post.authorId !== user.id) {
    redirect(`/posts/${uuid}`);
  }

  return <EditPostForm uuid={uuid} title={post.title} body={post.body} />;
}