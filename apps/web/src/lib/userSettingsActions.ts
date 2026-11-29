"use server";

import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { postListViewSchema } from "@noname/shared/validation";

// 投稿一覧の表示方法(リスト/カード)を、ログイン中のユーザーの設定として保存する。
// グループページの切り替えボタンと、アカウントのポップアップの両方から使う
export async function setPostListView(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  // 決まった値("list" か "card")以外が送られてきたら何もしない
  const parsed = postListViewSchema.safeParse(formData.get("view"));
  if (!parsed.success) {
    return;
  }
  const view = parsed.data;

  await prisma.user.update({
    where: { id: user.id },
    data: { postListView: view },
  });

  // どのグループのページでも同じ設定を使うので、全体を更新する
  revalidatePath("/", "layout");
}

// 投稿先を選ばずに投稿するときの確認ダイアログで「次回から表示しない」を選んだときに使う
export async function disablePrivatePostConfirm() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { confirmPrivatePost: false },
  });
}
