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
  hoverFrames = false,
  children,
}: {
  size: keyof typeof widths;
  className?: string;
  /** マウスを乗せたときに、テラコッタの枠を出すか(今は /home と /posts だけ。globals.css の hover-frame) */
  hoverFrames?: boolean;
  children: ReactNode;
}) {
  return (
    <main
      className={cn(
        // ページを移ったときに、中身がふわっと出る(サイドバーは動かさない)
        "mx-auto my-10 w-full animate-page-in px-4 motion-reduce:animate-none",
        widths[size],
        className,
      )}
      data-hover-frames={hoverFrames || undefined}
    >
      {children}
    </main>
  );
}
