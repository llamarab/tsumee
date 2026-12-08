import { getCurrentUser } from "@/lib/session";
import { getGroup } from "@/lib/groups";
import { redirect, notFound } from "next/navigation";
import { parseParam, groupIdParam } from "@noname/shared/validation";
import EditGroupForm from "./EditGroupForm";
import DeleteGroupForm from "./DeleteGroupForm";

export default async function EditGroupPage({ params }: { params: Promise<{ id: string }> }) {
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

  // メンバーでなければグループの存在自体を見せない(チェックは API が行う)
  const group = await getGroup(groupId);
  if (!group) {
    notFound();
  }

  // メンバーだが管理者ではない場合はグループページに戻す
  if (group.myRole !== "admin") {
    redirect(`/groups/${groupId}`);
  }

  // グループの削除は作成者だけ。削除の確認ダイアログに出す情報も API が返している
  const deleteButton = group.isOwner ? (
    <DeleteGroupForm
      groupId={groupId}
      groupName={group.name}
      soloPostsCount={group.soloPostsCount ?? 0}
      memberCount={group.members.length}
    />
  ) : null;

  return (
    <EditGroupForm
      groupId={groupId}
      name={group.name}
      description={group.description ?? ""}
      avatar={group.avatar}
      deleteButton={deleteButton}
    />
  );
}
