// Prisma Client の本体は packages/db にある(api と共通)。
// API への移行が終わったら、web からは DB に触らなくなるので、このファイルは消す
export { prisma } from "@noname/db";
