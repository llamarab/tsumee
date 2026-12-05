import { getCurrentUser } from "@/lib/session";
import { getMyGroups } from "@/lib/groups";
import HomePostForm from "@/components/HomePostForm";
import { redirect } from "next/navigation";
import PageContainer from "@/components/PageContainer";

export default async function HomePage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  // 投稿先として選べる、参加しているグループ
  const groups = await getMyGroups();

  return (
    <PageContainer size="wide" className="flex-1" hoverFrames>
      {/* グループに参加していなくても記事は書ける(自分だけが見られる非公開の投稿になる) */}
      <HomePostForm
        userId={String(user.id)}
        groups={groups}
        confirmPrivatePost={user.confirmPrivatePost}
      />
    </PageContainer>
  );
}
