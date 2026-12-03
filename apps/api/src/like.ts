// MySQL の LIKE では % と _ が「何にでも一致する」記号になる。
// Prisma の contains は検索の言葉をそのまま LIKE '%…%' に入れるので、
// 前に \ を付けて、ただの文字として探すようにする(\ 自体も \\ にする)
export function escapeLikePattern(text: string): string {
  return text.replace(/[\\%_]/g, "\\$&");
}
