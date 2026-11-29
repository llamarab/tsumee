import { getCurrentUser } from "@/lib/session";
import { getPost } from "@/lib/posts";
import { redirect, notFound } from "next/navigation";
import { parseParam, postUuidParam } from "@noname/shared/validation";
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
  // URL の uuid の形がおかしければ、DB に問い合わせずに「見つかりません」にする
  if (parseParam(postUuidParam, uuid) === null) {
    notFound();
  }

  // 見る権限のチェックは API が行う(見られない投稿は「見つかりません」)
  const post = await getPost(uuid);
  if (!post) {
    notFound();
  }

  // 見られるが自分の投稿ではない場合は、投稿のページに戻す
  if (!post.isAuthor) {
    redirect(`/posts/${uuid}`);
  }

  return <EditPostForm uuid={uuid} title={post.title} body={post.body} />;
}