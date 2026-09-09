import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import HomePostForm from "@/components/HomePostForm";
import Link from "next/link";

export default async function HomePage() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <main className="max-w-[400px] mx-auto my-10">
        <h1>招待制グループブログへようこそ</h1>
        <p>グループ内だけで共有できる、招待制のブログです。</p>
        <p>
          <Link href="/login">ログイン</Link> / <Link href="/signup">新規登録</Link>
        </p>
      </main>
    );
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
    <main className="flex-1 max-w-[600px] mx-auto my-10">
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
