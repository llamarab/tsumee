import { api } from "@/lib/api";

// 投稿まわりで、ページ(Server Components)が API から読み取るもの

/** 投稿の詳細(GET /posts/:uuid。見る人に合わせた情報も入っている) */
export type PostDetail = {
  uuid: string;
  title: string;
  body: string;
  authorName: string;
  isAuthor: boolean;
  /** どのグループにも載っていない(投稿者だけが見られる)投稿か */
  isPrivate: boolean;
  /** 今載っているグループの数 */
  postGroupCount: number;
  /** 自分が管理者を務めていて、この投稿を外せるグループ(他人の投稿のとき) */
  adminGroups: { id: number; name: string }[];
  /** 今載っているグループ(投稿者のときだけ入っている) */
  linkedGroupIds: number[];
};

/** 投稿の詳細を取得する。見る権限がない・存在しないときは null */
export async function getPost(uuid: string): Promise<PostDetail | null> {
  const res = await api(`/posts/${encodeURIComponent(uuid)}`);
  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(`投稿を取得できませんでした(${res.status})`);
  }
  return (await res.json()) as PostDetail;
}

/** 参加しているグループ(投稿先を選ぶときに使う)。参加した順 */
export async function getMyGroups(): Promise<{ id: number; name: string }[]> {
  const res = await api("/me/groups");
  if (!res.ok) {
    throw new Error(`参加しているグループを取得できませんでした(${res.status})`);
  }
  return (await res.json()) as { id: number; name: string }[];
}
