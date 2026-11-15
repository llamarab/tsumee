import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import HomePostForm from "@/components/HomePostForm";
import Link from "next/link";
import { Button } from "@/components/ui/button";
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
      {groups.length === 0 ? (
        <div className="border border-dashed border-border rounded-lg p-6 text-center mt-4">
          <p>まだ参加しているグループがありません。</p>
          <p className="text-muted-foreground text-sm">
            新しくグループを作るか、招待コードをお持ちならサイドバーの「+」から参加できます。
          </p>
          <Button asChild className="mt-2">
            <Link href="/groups/new">グループを作成する</Link>
          </Button>
        </div>
      ) : (
        <HomePostForm groups={groups} />
      )}
    </PageContainer>
  );
}
