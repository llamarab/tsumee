import { getCurrentUser } from "@/lib/session";
import { getMyGroups } from "@/lib/groups";
import { getPost } from "@/lib/posts";
import { redirect, notFound } from "next/navigation";
import { parseParam, postUuidParam } from "@noname/shared/validation";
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
  // URL の uuid の形がおかしければ、DB に問い合わせずに「見つかりません」にする
  if (parseParam(postUuidParam, uuid) === null) {
    notFound();
  }

  // 公開範囲を変えられるのは投稿者だけ。それ以外は「見つかりません」にする
  const post = await getPost(uuid);
  if (!post || !post.isAuthor) {
    notFound();
  }

  // 投稿先として選べる、参加しているグループ
  const groups = await getMyGroups();

  return (
    <VisibilityForm
      uuid={uuid}
      title={post.title}
      groups={groups}
      linkedGroupIds={post.linkedGroupIds}
    />
  );
}
