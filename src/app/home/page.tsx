import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import HomePostForm from "@/components/HomePostForm";
import { redirect } from "next/navigation";
import PageContainer from "@/components/PageContainer";

export default async function HomePage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const memberships = await prisma.groupMembership.findMany({
    where: { userId: user.id },
    include: { group: true },
    orderBy: { id: "asc" },
  });

  const groups = memberships.map((m) => ({
    id: Number(m.groupId),
    name: m.group.name,
  }));

  return (
    <PageContainer size="wide" className="flex-1">
      {/* グループに参加していなくても記事は書ける(自分だけが見られる非公開の投稿になる) */}
      <HomePostForm
        groups={groups}
        confirmPrivatePost={user.confirmPrivatePost}
      />
    </PageContainer>
  );
}
