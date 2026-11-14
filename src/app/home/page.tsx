import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import HomePostForm from "@/components/HomePostForm";
import Link from "next/link";
import { redirect } from "next/navigation";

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
    <main className="flex-1 max-w-150 mx-auto my-10">
      {groups.length === 0 ? (
        <div className="border border-dashed border-[#ccc] rounded-lg p-6 text-center mt-4">
          <p>まだ参加しているグループがありません。</p>
          <p className="text-[#666] text-sm">
            新しくグループを作るか、招待コードをお持ちなら上のフォームから参加できます。
          </p>
          <Link
            href="/groups/new"
            className="inline-block mt-2 px-4 py-2 bg-[#333] text-white rounded-md no-underline"
          >
            グループを作成する
          </Link>
        </div>
      ) : (
        <HomePostForm groups={groups} />
      )}
    </main>
  );
}
