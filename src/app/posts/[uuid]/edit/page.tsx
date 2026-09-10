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

  const post = await prisma.post.findUnique({
    where: { uuid },
    include: { postGroups: true },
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

  if (post.authorId !== user.id) {
    redirect(`/posts/${uuid}`);
  }

  return <EditPostForm uuid={uuid} title={post.title} body={post.body} />;
}