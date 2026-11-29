"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { api } from "@/lib/api";
import { getCurrentUser } from "@/lib/session";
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

  const res = await api("/me/settings", { method: "PATCH", body: { postListView: parsed.data } });
  if (!res.ok) {
    throw new Error(`表示方法を保存できませんでした(${res.status})`);
  }

  // どのグループのページでも同じ設定を使うので、全体を更新する
  revalidatePath("/", "layout");
}

// 投稿先を選ばずに投稿するときの確認ダイアログで「次回から表示しない」を選んだときに使う
export async function disablePrivatePostConfirm() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const res = await api("/me/settings", { method: "PATCH", body: { confirmPrivatePost: false } });
  if (!res.ok) {
    throw new Error(`設定を保存できませんでした(${res.status})`);
  }
}
