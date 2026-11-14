import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect, notFound } from "next/navigation";
import EditGroupForm from "./EditGroupForm";

export default async function EditGroupPage({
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

  // メンバーでなければグループの存在自体を見せない
  if (!membership) {
    notFound();
  }

  // メンバーだが管理者ではない場合はグループページに戻す
  if (membership.role !== "admin") {
    redirect(`/groups/${groupId}`);
  }

  return (
    <EditGroupForm
      groupId={groupId}
      name={membership.group.name}
      description={membership.group.description ?? ""}
    />
  );
}
