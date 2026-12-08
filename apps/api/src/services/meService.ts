import * as membershipRepository from "../repositories/membershipRepository";
import * as userRepository from "../repositories/userRepository";
import { avatarVersion } from "./avatarService";

// ログイン中のユーザー自身の処理の中身(Service)

/**
 * 参加しているグループ(参加した順)。投稿先を選ぶとき・サイドバーで使う。
 * サイドバーのアイコン用に、メンバー(参加した順)の id・名前・アイコンの写真の版も返す
 */
export async function listMyGroups(userId: bigint) {
  const memberships = await membershipRepository.listGroupsOfUser(userId);
  return memberships.map((m) => ({
    id: m.group.id,
    name: m.group.name,
    avatar: avatarVersion(m.group.avatarKey),
    members: m.group.memberships.map(({ user }) => ({
      id: user.id.toString(),
      name: user.username,
      avatar: avatarVersion(user.avatarKey),
    })),
  }));
}

/** 設定を変える(投稿一覧の表示方法、投稿先なしで投稿するときの確認ダイアログ)。変える項目だけを渡す */
export async function updateSettings(
  userId: bigint,
  settings: Parameters<typeof userRepository.updateUserSettings>[1],
): Promise<void> {
  await userRepository.updateUserSettings(userId, settings);
}
