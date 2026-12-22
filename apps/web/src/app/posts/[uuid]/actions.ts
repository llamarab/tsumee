"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { api, apiError } from "@/lib/api";
import { getCurrentUser } from "@/lib/session";
import { parseParam, postUuidParam } from "@tsumee/shared/validation";
import { setFlash } from "@/lib/flash";
import { getSafePostListPath } from "@/lib/nextPath";

// 削除・グループから外すのダイアログ(useConfirm で開く確認ダイアログ)は、{ error } を返すとダイアログの中に表示する
type ActionResult = { error?: string };

// uuid は URL に入れて API を呼ぶので、形を先に確かめておく
function readUuid(formData: FormData): string | null {
  return parseParam(postUuidParam, formData.get("uuid"));
}

// 投稿そのものの削除。投稿先のすべてのグループから消えるので、投稿者本人だけができる(API が確かめる)
export async function deletePost(formData: FormData): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const uuid = readUuid(formData);
  if (uuid === null) {
    return { error: "不正な操作です" };
  }

  // 削除したあとは、記事を開いた一覧(from)に戻す。わからなければ自分の投稿一覧へ
  const backTo = getSafePostListPath(formData.get("from")) ?? "/posts";

  const res = await api(`/posts/${uuid}`, { method: "DELETE" });
  // すでに無い投稿なら、そのまま一覧に戻す
  if (res.status === 404) {
    redirect(backTo);
  }
  if (!res.ok) {
    return { error: await apiError(res) };
  }

  revalidatePath("/", "layout");
  await setFlash("post-deleted");
  redirect(backTo);
}

// 管理者が他人の投稿を、自分が管理者を務めるグループのうち選んだグループから外す(API が確かめる)。
// 投稿そのものは消さないので、外さなかったグループには残る。
// どのグループにも載らなくなった場合は、投稿者だけが見られる非公開の投稿になる
export async function removePostFromAdminGroups(formData: FormData): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const uuid = readUuid(formData);
  if (uuid === null) {
    return { error: "不正な操作です" };
  }

  const res = await api(`/posts/${uuid}/groups`, {
    method: "DELETE",
    body: { groupIds: formData.getAll("groupIds") },
  });
  if (res.status === 404) {
    redirect("/home");
  }
  if (!res.ok) {
    return { error: await apiError(res) };
  }
  const { groupIds } = (await res.json()) as { groupIds: number[] };

  revalidatePath("/", "layout");
  // 外したグループのページへ戻る(投稿ページには見る権限がなくなっていることがあるため)
  await setFlash("post-removed-from-groups");
  redirect(`/groups/${groupIds[0]}`);
}
