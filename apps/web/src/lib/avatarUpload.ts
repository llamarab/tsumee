import { revalidatePath } from "next/cache";
import { LIMITS } from "@tsumee/shared/limits";
import { api, apiError } from "@/lib/api";

// アイコンの写真を API に送る(自分のアイコンと、グループのアイコンで共通)。
// サーバーアクションの中から呼ぶ。大きさと中身(画像か)は API でも確かめる

export type AvatarResult = { ok: boolean; message: string };

/** formData の avatar(ブラウザで丸く切り取った画像)を、path に PUT で送る */
export async function uploadAvatar(path: string, formData: FormData): Promise<AvatarResult> {
  const file = formData.get("avatar");
  if (!(file instanceof Blob) || file.size === 0) {
    return { ok: false, message: "画像を選んでください" };
  }
  if (file.size > LIMITS.avatarUploadBytes) {
    return { ok: false, message: "画像が大きすぎます" };
  }
  const res = await api(path, {
    method: "PUT",
    raw: { data: await file.arrayBuffer(), contentType: file.type || "application/octet-stream" },
  });
  if (!res.ok) {
    return { ok: false, message: await apiError(res) };
  }
  // サイドバーなどのアイコンを、新しい写真で表示し直す
  revalidatePath("/", "layout");
  return { ok: true, message: "アイコンを変更しました" };
}
