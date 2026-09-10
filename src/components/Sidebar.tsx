import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import UserMenu from "./UserMenu";
import Link from "next/link";
import AddGroupMenu from "./AddGroupMenu";

export default async function Sidebar() {
  const user = await getCurrentUser();

  if (!user) {
    return null;
  }

  const memberships = await prisma.groupMembership.findMany({
    where: { userId: user.id },
    include: {
      group: {
        include: {
          memberships: {
            include: { user: true },
            orderBy: { id: "asc" },
          },
        },
      },
    },
    orderBy: { id: "asc" },
  });

  const myPosts = await prisma.post.findMany({
    where: { authorId: user.id },
    orderBy: { createdAt: "desc" },
    take: 5,
    include: { postGroups: { include: { group: true } } },
  });

  return (
    <aside className="w-80 shrink-0 bg-[#f7e9ec] p-6 box-border">
      <div className="flex justify-between items-center mb-6">
        <Link
          href="/home"
          className="bg-white rounded-lg px-4 py-2 no-underline text-inherit text-sm"
        >
          サイトアイコン
        </Link>
        <UserMenu username={user.username} />
      </div>

      <div className="flex justify-between items-center mb-2">
        <h2 className="text-base m-0">参加中のグループ</h2>
        <AddGroupMenu />
      </div>

      {memberships.length === 0 ? (
        <p className="text-[#666] text-sm">まだ参加しているグループがありません</p>
      ) : (
        <div className="flex flex-col gap-3">
          {memberships.map((m) => (
            <Link
              key={String(m.groupId)}
              href={`/groups/${m.groupId}`}
              className="flex items-center gap-3 bg-white rounded-2xl p-3 no-underline text-inherit"
            >
              <div className="w-10 h-10 rounded-full bg-[#e8d9ee] flex items-center justify-center text-base shrink-0">
                {m.group.name.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="m-0 font-bold text-sm">{m.group.name}</p>
                <div className="flex gap-1 mt-1.5">
                  {m.group.memberships.map((mem) => (
                    <div
                      key={mem.id}
                      title={mem.user.username}
                      className="w-5 h-5 rounded-full bg-[#ddd] flex items-center justify-center text-[10px]"
                    >
                      {mem.user.username.charAt(0)}
                    </div>
                  ))}
                </div>
              </div>
              <span>→</span>
            </Link>
          ))}
        </div>
      )}

      <h2 className="text-base mt-6 mb-2">自分が書いた記事</h2>
      {myPosts.length === 0 ? (
        <p className="text-[#666] text-sm">まだ記事を書いていません</p>
      ) : (
        <ul className="list-none p-0">
          {myPosts.map((post) => (
            <li key={post.id} className="mb-2">
              <Link href={`/posts/${post.uuid}`} className="no-underline text-inherit">
                <p className="m-0 text-sm">{post.title}</p>
                <p className="m-0 text-xs text-[#666]">
                  {post.postGroups.length > 0
                    ? post.postGroups.map((pg) => pg.group.name).join("・")
                    : "非公開(グループ削除済み)"}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}
