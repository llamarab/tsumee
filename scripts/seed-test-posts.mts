// テスト用の投稿を100件作る(ページ分けなどを試すため)。
//
//   作る:  npm run db:seed:test        (.env の DB = Pi に作る)
//   消す:  npm run db:seed:test:clean
//
// 普段のデータに混ざらないよう、テスト用のユーザー(SEED_EMAIL)を1人作り、
// そのユーザーが作ったテスト用のグループ2つに、ランダムで公開する(一部は非公開)。
// 投稿日時は、過去90日の中でランダムにする(日付ごと・月ごとの一覧でも試せるように)。
// --clean では、このテスト用ユーザーに関わるもの(投稿・グループ・ユーザー)だけを消す
import crypto from "node:crypto";
import { prisma } from "@noname/db";
import { hashPassword } from "../apps/api/src/password.ts";

const SEED_EMAIL = "seed-posts@example.com";
const SEED_USERNAME = "テスト投稿者";
const GROUP_NAMES = ["テスト用グループA", "テスト用グループB"];
const POST_COUNT = 100;
const DAYS = 90;

const TITLE_WORDS = [
  "朝",
  "夜",
  "週末",
  "散歩",
  "読書",
  "料理",
  "旅行",
  "仕事",
  "映画",
  "カフェ",
  "雨の日",
  "ジョギング",
];
const TITLE_ENDS = ["の日記", "のメモ", "について", "の記録", "で思ったこと", "のこと"];
const SENTENCES = [
  "今日は少し早く起きた。",
  "天気がよかったので、遠回りして帰った。",
  "新しい本を読み始めた。思ったより面白い。",
  "夕ご飯はカレーにした。",
  "友だちと久しぶりに話せて楽しかった。",
  "やることが多くて、あっという間に一日が終わった。",
  "明日はもう少しゆっくりしたい。",
  "駅前に新しいお店ができていた。",
  "3キロ走った。少しずつ慣れてきた。",
  "映画を観て、帰りにコーヒーを飲んだ。",
];

const pick = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];

function randomBody(): string {
  const count = 2 + Math.floor(Math.random() * 5);
  return Array.from({ length: count }, () => pick(SENTENCES)).join("\n");
}

async function clean() {
  const user = await prisma.user.findUnique({ where: { email: SEED_EMAIL } });
  if (!user) {
    console.log("テスト用ユーザーはいません。消すものはありません");
    return;
  }
  const groups = await prisma.groupTable.findMany({
    where: { createdBy: user.id },
    select: { id: true },
  });
  const groupIds = groups.map((g) => g.id);

  // 外部キーの子 → 親の順に消す
  await prisma.$transaction([
    prisma.postGroup.deleteMany({
      where: { OR: [{ post: { authorId: user.id } }, { groupId: { in: groupIds } }] },
    }),
    prisma.post.deleteMany({ where: { authorId: user.id } }),
    prisma.inviteCode.deleteMany({ where: { groupId: { in: groupIds } } }),
    prisma.groupMembership.deleteMany({
      where: { OR: [{ userId: user.id }, { groupId: { in: groupIds } }] },
    }),
    prisma.groupTable.deleteMany({ where: { id: { in: groupIds } } }),
    prisma.session.deleteMany({ where: { userId: user.id } }),
    prisma.user.delete({ where: { id: user.id } }),
  ]);
  console.log(`テスト用ユーザーと、そのグループ ${groupIds.length} 個・投稿を消しました`);
}

async function seed() {
  if (await prisma.user.findUnique({ where: { email: SEED_EMAIL } })) {
    console.log("テスト用ユーザーがもういます。作り直すときは、先に --clean で消してください");
    return;
  }

  // ログインして確かめられるよう、パスワードは毎回ランダムに作って表示する
  const password = crypto.randomBytes(9).toString("base64url");
  const user = await prisma.user.create({
    data: {
      username: SEED_USERNAME,
      email: SEED_EMAIL,
      passwordHash: await hashPassword(password),
    },
  });

  const groups = [];
  for (const name of GROUP_NAMES) {
    const group = await prisma.groupTable.create({
      data: { name, description: "テスト用のグループです", createdBy: user.id },
    });
    await prisma.groupMembership.create({
      data: { groupId: group.id, userId: user.id, role: "admin" },
    });
    groups.push(group);
  }

  const now = Date.now();
  let privateCount = 0;
  for (let i = 0; i < POST_COUNT; i++) {
    const createdAt = new Date(now - Math.floor(Math.random() * DAYS * 24 * 60 * 60 * 1000));
    // 公開先: A だけ・B だけ・両方・非公開 のどれか
    const targets = pick([[groups[0]], [groups[1]], groups, []]);
    if (targets.length === 0) privateCount++;
    await prisma.post.create({
      data: {
        uuid: crypto.randomUUID(),
        authorId: user.id,
        title: `${pick(TITLE_WORDS)}${pick(TITLE_ENDS)}`,
        body: randomBody(),
        createdAt,
        postGroups: { create: targets.map((g) => ({ groupId: g.id, createdAt })) },
      },
    });
  }

  console.log(`投稿を ${POST_COUNT} 件作りました(うち非公開 ${privateCount} 件)`);
  console.log(`グループ: ${groups.map((g) => `${g.name}(/groups/${g.id})`).join("、")}`);
  console.log("このユーザーでログインして確かめてください");
  console.log(`  メールアドレス: ${SEED_EMAIL}`);
  console.log(`  パスワード:     ${password}`);
}

try {
  await (process.argv.includes("--clean") ? clean() : seed());
} finally {
  await prisma.$disconnect();
}
