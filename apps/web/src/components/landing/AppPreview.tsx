import { HugeiconsIcon } from "@hugeicons/react";
import { UserGroupIcon } from "@hugeicons/core-free-icons";

/**
 * LP の最初の画面に置く、記事を書く画面の見本(絵)。
 * 画像ではなく HTML と CSS で描いているので、どの画面でもくっきり見える。
 * 中身は架空の記事。操作はできないので、読み上げでは「記事を書く画面の見本」とだけ伝える
 */
export default function AppPreview() {
  return (
    <div
      role="img"
      aria-label="記事を書く画面の見本"
      className="relative w-full max-w-md rotate-1 rounded-2xl border border-border bg-card p-5 shadow-xl shadow-primary/10"
    >
      {/* ウィンドウの上の3つの丸 */}
      <div className="mb-4 flex gap-1.5" aria-hidden="true">
        <span className="size-2.5 rounded-full bg-[#ff5f57]" />
        <span className="size-2.5 rounded-full bg-[#febc2e]" />
        <span className="size-2.5 rounded-full bg-[#28c840]" />
      </div>
      <div aria-hidden="true" className="grid gap-3">
        {/* 投稿先のグループ */}
        <div className="flex justify-end gap-1.5">
          <span className="flex items-center gap-1 rounded-full bg-accent px-2.5 py-0.5 text-xs text-foreground/80">
            <HugeiconsIcon icon={UserGroupIcon} strokeWidth={2} className="size-3.5" />
            家族
          </span>
          <span className="rounded-full border border-border px-2.5 py-0.5 text-xs text-muted-foreground">
            友だち
          </span>
        </div>
        <p className="m-0 border-b border-border pb-2 text-lg font-bold tracking-wider text-foreground/80">
          冬の散歩
        </p>
        <div className="grid gap-1.5 text-sm/relaxed text-foreground/70">
          <p className="m-0">少し早起きして、近くの公園まで歩いた。</p>
          <p className="m-0">
            空気が冷たくて、白い息が出た。帰りに寄ったパン屋のクロワッサンがおいしかった。
          </p>
        </div>
        <span className="mt-1 rounded-md bg-primary py-1.5 text-center text-sm text-primary-foreground">
          投稿する
        </span>
      </div>
    </div>
  );
}
