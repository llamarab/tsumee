import { prisma } from "../src/lib/prisma";

async function main() {
  // ユーザーを1件作成
  const user = await prisma.user.create({
    data: {
      username: "test_taishi1",
      email: "test1@example.com",
      passwordHash: "dummy-hash-for-now", // Argon2でのハッシュ化はまだ未実装なので仮の文字列
    },
  });
  console.log("作成されたユーザー:", user);

  // 全ユーザーを取得して確認
  const users = await prisma.user.findMany();
  console.log("全ユーザー:", users);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });