import { randomBytes } from "node:crypto";
import sharp from "sharp";
import { LIMITS } from "@tsumee/shared/limits";
import { logger } from "../logger";
import * as groupRepository from "../repositories/groupRepository";
import * as membershipRepository from "../repositories/membershipRepository";
import * as userRepository from "../repositories/userRepository";
import { storage } from "../storage";
import { isAdmin } from "./permissionService";

// アイコンの写真の処理の中身(Service)。
// ブラウザで丸く切り取った画像を受け取り、256×256 の WebP に縮めて保存場所(S3)に置く。
// 縮めるときに、撮影場所などの写真の情報(Exif)は取り除かれる(sharp はそのままでは書き出さない)

/** 保存するアイコンの大きさ(縦横 px)。画面では大きくても 48px なので、高解像度の画面でもきれいに見える大きさ */
const AVATAR_SIZE = 256;
/** 受け取る画像の形式 */
const ACCEPTED_FORMATS = ["jpeg", "png", "webp"];
/** 縦横の画素の数の上限(とても大きな画像で、サーバーのメモリを使い切らないように) */
const MAX_INPUT_PIXELS = 5000 * 5000;

export type AvatarImageError = "empty" | "too_large" | "not_image";

/** 受け取った画像を確かめて、アイコン用の WebP にする */
export async function toAvatarImage(
  input: Buffer,
): Promise<{ ok: true; image: Buffer } | { ok: false; reason: AvatarImageError }> {
  if (input.length === 0) return { ok: false, reason: "empty" };
  if (input.length > LIMITS.avatarUploadBytes) return { ok: false, reason: "too_large" };
  try {
    const source = sharp(input, { limitInputPixels: MAX_INPUT_PIXELS });
    const { format } = await source.metadata();
    if (!format || !ACCEPTED_FORMATS.includes(format)) return { ok: false, reason: "not_image" };
    const image = await source
      // 写真の向きの情報どおりに回してから、正方形に縮める
      .rotate()
      .resize(AVATAR_SIZE, AVATAR_SIZE, { fit: "cover" })
      .webp({ quality: 85 })
      .toBuffer();
    return { ok: true, image };
  } catch {
    // 画像として読めない(壊れている・画像ではない)
    return { ok: false, reason: "not_image" };
  }
}

/**
 * 保存場所での名前から、画面に渡す「版」(ファイル名のランダムな部分)を取り出す。
 * 写真を変えると版も変わるので、画像の URL に入れておけば、ブラウザが古い画像を出し続けない
 */
export function avatarVersion(avatarKey: string | null): string | null {
  if (!avatarKey) return null;
  return avatarKey.slice(avatarKey.lastIndexOf("/") + 1).replace(/\.webp$/, "");
}

/** 新しい写真の保存場所での名前。毎回ランダムな名前にする(古い写真と区別するため) */
function newAvatarKey(kind: "users" | "groups", id: bigint | number): string {
  return `avatars/${kind}/${id}/${randomBytes(8).toString("hex")}.webp`;
}

/** 古い写真を消す。失敗しても、アイコンの変更そのものは済んでいるので、ログに残すだけにする */
async function deleteOldAvatar(avatarKey: string | null): Promise<void> {
  if (!avatarKey) return;
  try {
    await storage.delete(avatarKey);
  } catch (err) {
    logger.warn("古いアイコンの写真を消せませんでした", {
      key: avatarKey,
      error: err instanceof Error ? err.message : String(err),
    });
  }
}

/** 自分のアイコンを写真にする。新しい版を返す */
export async function setUserAvatar(
  user: { id: bigint; avatarKey: string | null },
  input: Buffer,
): Promise<{ ok: true; avatar: string } | { ok: false; reason: AvatarImageError }> {
  const result = await toAvatarImage(input);
  if (!result.ok) return result;

  const key = newAvatarKey("users", user.id);
  await storage.put(key, result.image, "image/webp");
  await userRepository.updateAvatarKey(user.id, key);
  await deleteOldAvatar(user.avatarKey);
  return { ok: true, avatar: avatarVersion(key)! };
}

/** アカウント・グループを消したあとに、残った写真を消す */
export async function deleteAvatarFile(avatarKey: string | null): Promise<void> {
  await deleteOldAvatar(avatarKey);
}

/**
 * ユーザーのアイコンの画像。見られるのは、本人と、同じグループに入っている人だけ。
 * 見られない・写真がないときは null(どちらなのかは区別しない)
 */
export async function getUserAvatarImage(viewerId: bigint, userId: bigint): Promise<Buffer | null> {
  if (viewerId !== userId && !(await membershipRepository.sharesGroup(viewerId, userId))) {
    return null;
  }
  const key = await userRepository.findAvatarKey(userId);
  if (!key) return null;
  return storage.get(key);
}

// ---- グループのアイコン ----

/** グループのアイコンを写真にする(管理者だけ)。新しい版を返す */
export async function setGroupAvatar(
  groupId: number,
  userId: bigint,
  input: Buffer,
): Promise<{ ok: true; avatar: string } | { ok: false; reason: AvatarImageError | "forbidden" }> {
  const membership = await membershipRepository.findMembership(groupId, userId);
  const group = isAdmin(membership) ? await groupRepository.findGroupById(groupId) : null;
  if (!group) return { ok: false, reason: "forbidden" };

  const result = await toAvatarImage(input);
  if (!result.ok) return result;

  const key = newAvatarKey("groups", groupId);
  await storage.put(key, result.image, "image/webp");
  await groupRepository.updateGroupAvatarKey(groupId, key);
  await deleteOldAvatar(group.avatarKey);
  return { ok: true, avatar: avatarVersion(key)! };
}

/**
 * グループのアイコンの画像。見られるのはメンバーだけ。
 * 見られない・写真がないときは null(どちらなのかは区別しない)
 */
export async function getGroupAvatarImage(
  viewerId: bigint,
  groupId: number,
): Promise<Buffer | null> {
  const membership = await membershipRepository.findMembership(groupId, viewerId);
  const group = membership ? await groupRepository.findGroupById(groupId) : null;
  if (!group?.avatarKey) return null;
  return storage.get(group.avatarKey);
}
