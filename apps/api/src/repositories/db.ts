import { prisma, type Prisma } from "@tsumee/db";

// Repository で共通に使うもの

/** DB の接続。ふだんは prisma をそのまま使い、トランザクションの中では tx を渡す */
export type Db = Prisma.TransactionClient;

/** id。DB では BigInt だが、URL から読んだ id は number なので、どちらでも受け取る */
export type Id = bigint | number;

/** id の並び。bigint と number が混ざらないようにする(Prisma の型がそうなっているため) */
export type IdList = bigint[] | number[];

/** 渡した処理を、1つのトランザクションの中で動かす(途中で失敗したら全部取り消す) */
export function runInTransaction<T>(fn: (tx: Db) => Promise<T>): Promise<T> {
  return prisma.$transaction(fn);
}
