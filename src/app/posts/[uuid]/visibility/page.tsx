import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect, notFound } from "next/navigation";
import VisibilityForm from "./VisibilityForm";

export default async function VisibilityPage({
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

  if (!post || post.authorId !== user.id) {
    notFound();
  }

  const memberships = await prisma.groupMembership.findMany({
    where: { userId: user.id },
    include: { group: true },
  });

  return (
    <VisibilityForm
      uuid={uuid}
      title={post.title}
      groups={memberships.map((m) => ({ id: Number(m.groupId), name: m.group.name }))}
      linkedGroupIds={post.postGroups.map((pg) => Number(pg.groupId))}
    />
  );
}
