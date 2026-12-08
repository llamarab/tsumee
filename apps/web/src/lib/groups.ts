import { api } from "@/lib/api";

// グループまわりで、ページ(Server Components)が API から読み取るもの

/** 参加しているグループ(GET /me/groups) */
export type MyGroup = {
  id: number;
  name: string;
  /** アイコンの写真の版(写真がなければ null) */
  avatar: string | null;
  /** メンバー(参加した順。サイドバーのアイコンに使う)。avatar は写真の版(写真がなければ null) */
  members: { id: string; name: string; avatar: string | null }[];
};

/** グループの詳細(GET /groups/:id。見る人に合わせた情報も入っている) */
export type GroupDetail = {
  id: number;
  name: string;
  description: string | null;
  /** アイコンの写真の版(写真がなければ null) */
  avatar: string | null;
  /** 自分の役割 */
  myRole: "admin" | "member";
  /** 自分がグループの作成者か */
  isOwner: boolean;
  inviteCode: string | null;
  members: {
    userId: string;
    username: string;
    role: "admin" | "member";
    isOwner: boolean;
    isMe: boolean;
  }[];
  /** このグループにしか載っていない投稿の数(作成者のときだけ入っている。削除の確認に使う) */
  soloPostsCount: number | null;
};

/** 参加しているグループ(参加した順) */
export async function getMyGroups(): Promise<MyGroup[]> {
  const res = await api("/me/groups");
  if (!res.ok) {
    throw new Error(`参加しているグループを取得できませんでした(${res.status})`);
  }
  return (await res.json()) as MyGroup[];
}

/** グループの詳細を取得する。メンバーではない・存在しないときは null */
export async function getGroup(groupId: number): Promise<GroupDetail | null> {
  const res = await api(`/groups/${groupId}`);
  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(`グループを取得できませんでした(${res.status})`);
  }
  return (await res.json()) as GroupDetail;
}
