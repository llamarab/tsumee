import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

// ページ幅は2種類に絞る。幅を変えたいときはここだけ直す
const widths = {
  /** ログイン・登録・設定など、項目の少ないフォーム向け(400px) */
  narrow: "max-w-100",
  /** 投稿やグループなど、内容を読む・書く画面向け(600px) */
  wide: "max-w-150",
  /** グループページなど、カードを並べる一覧向け(720px) */
  list: "max-w-180",
} as const;

export default function PageContainer({
  size,
  className,
  children,
}: {
  size: keyof typeof widths;
  className?: string;
  children: ReactNode;
}) {
  return (
    <main className={cn("w-full mx-auto my-10 px-4", widths[size], className)}>
      {children}
    </main>
  );
}
