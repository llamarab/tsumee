import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect, notFound } from "next/navigation";
import { parseParam, groupIdParam } from "@noname/shared/validation";
import EditGroupForm from "./EditGroupForm";
import DeleteGroupForm from "./DeleteGroupForm";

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
  // URL の ID がおかしければ、DB に問い合わせずに「見つかりません」にする
  const groupId = parseParam(groupIdParam, id);
  if (groupId === null) {
    notFound();
  }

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

  // グループの削除は作成者だけ。削除の確認ダイアログに出す情報もここで集める
  const isOwner = membership.group.createdBy === user.id;
  let deleteButton = null;
  if (isOwner) {
    const [memberCount, posts] = await Promise.all([
      prisma.groupMembership.count({ where: { groupId } }),
      prisma.post.findMany({
        where: { postGroups: { some: { groupId } } },
        select: { _count: { select: { postGroups: true } } },
      }),
    ]);
    // このグループにしか載っていない記事(削除後は投稿者だけが見られる非公開の投稿になる)
    const soloPostsCount = posts.filter((p) => p._count.postGroups <= 1).length;

    deleteButton = (
      <DeleteGroupForm
        groupId={groupId}
        groupName={membership.group.name}
        soloPostsCount={soloPostsCount}
        memberCount={memberCount}
      />
    );
  }

  return (
    <EditGroupForm
      groupId={groupId}
      name={membership.group.name}
      description={membership.group.description ?? ""}
      deleteButton={deleteButton}
    />
  );
}
