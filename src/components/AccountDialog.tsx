"use client";

import { logoutAction } from "@/app/logout/actions";
import { setPostListView } from "@/lib/userSettingsActions";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

type PostListView = "list" | "card";

const VIEW_LABELS: Record<PostListView, string> = {
  list: "リスト",
  card: "カード",
};

// サイドバーのアイコンを押すと開くポップアップ。
// アカウント情報・設定・ログアウトをここにまとめている(以前のマイページとユーザーメニューの代わり)
export default function AccountDialog({
  username,
  email,
  postListView,
}: {
  username: string;
  email: string;
  postListView: PostListView;
}) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button aria-label="アカウントと設定" className="rounded-full cursor-pointer">
          <Avatar className="size-9">
            <AvatarFallback className="bg-avatar text-foreground text-base">
              {username.charAt(0)}
            </AvatarFallback>
          </Avatar>
        </button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>アカウントと設定</DialogTitle>
          {/* 画面には出さないが、読み上げソフト向けに説明を付けておく */}
          <DialogDescription className="sr-only">
            アカウント情報の確認、表示の設定、ログアウトができます
          </DialogDescription>
        </DialogHeader>

        <section className="flex items-center gap-3">
          <Avatar className="size-12">
            <AvatarFallback className="bg-avatar text-foreground text-lg">
              {username.charAt(0)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="m-0 font-bold truncate">{username}</p>
            <p className="m-0 text-sm text-muted-foreground truncate">{email}</p>
          </div>
        </section>

        <section className="border-t border-border pt-4">
          <h3 className="m-0 mb-3 text-sm font-bold">設定</h3>
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm">投稿一覧の表示</span>
            {/* 押したボタンの value がサーバーに送られ、設定として保存される */}
            <form action={setPostListView} className="flex gap-1">
              {(Object.keys(VIEW_LABELS) as PostListView[]).map((v) => (
                <Button
                  key={v}
                  type="submit"
                  name="view"
                  value={v}
                  size="sm"
                  variant={v === postListView ? "secondary" : "ghost"}
                  aria-pressed={v === postListView}
                >
                  {VIEW_LABELS[v]}
                </Button>
              ))}
            </form>
          </div>
        </section>

        <section className="border-t border-border pt-4">
          <form action={logoutAction}>
            <Button type="submit" variant="outline" className="w-full">
              ログアウト
            </Button>
          </form>
        </section>
      </DialogContent>
    </Dialog>
  );
}
