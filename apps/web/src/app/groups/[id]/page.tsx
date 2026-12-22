import GroupAvatar from "@/components/GroupAvatar";
import { getCurrentUser } from "@/lib/session";
import { getGroup } from "@/lib/groups";
import { redirect, notFound } from "next/navigation";
import { parseParam, groupIdParam } from "@tsumee/shared/validation";
import GroupMenu from "./GroupMenu";
import { LIMITS } from "@tsumee/shared/limits";
import PostList from "@/components/PostList";
import PostSearchBox from "@/components/PostSearchBox";
import PageContainer from "@/components/PageContainer";
import { loadPostPeriod } from "@/lib/postDates";
import { emphasisText } from "@/lib/textStyles";
import { cn } from "@/lib/utils";

export default async function GroupDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const { id } = await params;
  // URL の ID がおかしければ、DB に問い合わせずに「見つかりません」にする
  const groupId = parseParam(groupIdParam, id);
  if (groupId === null) {
    notFound();
  }

  // メンバーかどうかのチェックは API が行う(メンバーでなければグループの存在自体を見せない)
  const group = await getGroup(groupId);
  if (!group) {
    notFound();
  }

  const isAdmin = group.myRole === "admin";

  const urlParams = await searchParams;
  // ?q= があれば、タイトルか本文にその言葉が含まれる投稿だけを、日付に関係なくすべての中から探す(投稿一覧ページと同じ)
  const query =
    typeof urlParams.q === "string" ? urlParams.q.trim().slice(0, LIMITS.searchQuery) : "";

  // 投稿は最初は日付ごと(今日)に表示する。?date=all ですべて、?month= で月ごとになる
  const postList = await loadPostPeriod({
    apiPath: query
      ? `/groups/${groupId}/posts?q=${encodeURIComponent(query)}`
      : `/groups/${groupId}/posts`,
    basePath: `/groups/${groupId}`,
    searchParams: query ? {} : urlParams,
    defaultMode: query ? "all" : "day",
  });
  if (!postList) {
    notFound();
  }

  // 作成者(グループを作った人)は管理者とは別の役割として扱う。
  // 作成者のメンバー情報の role も "admin" なので、管理者ができる操作はすべて作成者もできる
  const isOwner = group.isOwner;

  return (
    // 上の余白を広めにとって、全体を少し下げている
    <PageContainer size="list" className="mt-20">
      {/*
        グループ名と説明は中央にまとめ、右にランチャー(メンバー・招待・編集)を置く。
        左にもランチャーと同じ幅(36px)の空きを取って、名前と説明がページのちょうど真ん中に来るようにする。
        ランチャーのボタンの高さで、グループ名と説明の間が開かないようにするため、まとめて1つの列に入れている
      */}
      <div className="grid grid-cols-[--spacing(9)_minmax(0,1fr)_--spacing(9)] items-start gap-2">
        <div aria-hidden="true" />
        <div className="min-w-0 text-center">
          {/*
            グループ名はほかの文字より少し大きくする(投稿一覧ページの見出しと同じ大きさ)。
            左にグループのアイコンを並べ、アイコンと名前をまとめて中央に置く
          */}
          <div className="flex items-center justify-center gap-2">
            <GroupAvatar
              className="size-7"
              groupId={groupId}
              name={group.name}
              avatar={group.avatar}
              fallbackClassName="text-sm"
            />
            <h1 className={cn("min-w-0 text-lg/snug break-words", emphasisText)}>{group.name}</h1>
          </div>
          {/*
            説明の長さや有無で下の投稿一覧の位置がずれないよう、常に1行分の高さにする。
            長い説明は「…」で省略し、マウスを乗せると全文が出る
          */}
          <p
            className="mt-2 h-[1lh] truncate text-xs text-muted-foreground"
            title={group.description ?? undefined}
          >
            {group.description}
          </p>
        </div>
        <GroupMenu
          groupId={groupId}
          groupName={group.name}
          inviteCode={group.inviteCode}
          isAdmin={isAdmin}
          memberCount={group.members.length}
          isOwner={isOwner}
        />
      </div>

      <PostList
        view={user.postListView}
        period={postList.period}
        posts={postList.posts}
        more={postList.more}
        search={{
          box: <PostSearchBox basePath={`/groups/${groupId}`} query={query} />,
          query,
        }}
      />
    </PageContainer>
  );
}
