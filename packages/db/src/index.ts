import { PrismaClient } from "@prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";

// DB に接続する Prisma Client。api だけが使う(web は API を通してデータを扱い、DB には触らない)。
// 接続先は環境変数(DB_*)で決まる。.env はリポジトリのルートにあり、
// ルートの npm スクリプト(scripts/with-env.mjs)が読み込んでからアプリを起動する

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

const adapter = new PrismaMariaDb({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  connectionLimit: 5,
});

export const prisma = globalForPrisma.prisma ?? new PrismaClient({ adapter });

// 開発中はファイルを保存するたびに読み込み直されるので、接続が増えないよう使い回す
if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

// 型(Prisma.TransactionClient など)やモデルの型も、ここから使えるようにする
export * from "@prisma/client";
