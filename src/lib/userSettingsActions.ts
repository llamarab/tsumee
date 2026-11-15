"use server";

import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

// 投稿一覧の表示方法(リスト/カード)を、ログイン中のユーザーの設定として保存する。
// グループページの切り替えボタンと、アカウントのポップアップの両方から使う
export async function setPostListView(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const view = formData.get("view");
  // 決まった値以外が送られてきたら何もしない
  if (view !== "list" && view !== "card") {
    return;
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { postListView: view },
  });

  // どのグループのページでも同じ設定を使うので、全体を更新する
  revalidatePath("/", "layout");
}
