import type { Metadata } from "next";
import { Zen_Kaku_Gothic_New, Zen_Maru_Gothic } from "next/font/google";
import "./globals.css";
import Sidebar from "@/components/Sidebar";
import QueryProvider from "@/components/QueryProvider";
import FlashToast from "@/components/FlashToast";
import ConfirmDialogHost from "@/components/ConfirmDialogHost";
import { Toaster } from "@/components/ui/sonner";
import { cn } from "@/lib/utils";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";

// アプリ全体の文字に使う角ゴシック「Zen Kaku Gothic New」(Google Fonts、SIL OFL 1.1)。
// --font-sans に入れるので、font-sans(ふだんの文字)も記事のタイトル・本文もこのフォントになる。
// 日本語は文字の範囲ごとに分かれたファイルで配られ、使った文字の分だけ読み込まれる。
// 太さは、アプリで使っている ふつう(400)・やや太め(500)・太字(700) を読み込む
const zenKakuGothicNew = Zen_Kaku_Gothic_New({
  weight: ["400", "500", "700"],
  variable: "--font-sans",
  display: "swap",
  // 日本語のファイルは数が多いので先読みしない
  preload: false,
  // 読み込みが終わるまで(または失敗したとき)は、端末に入っているゴシック体で表示する
  fallback: ["Hiragino Sans", "Yu Gothic", "sans-serif"],
});

// ロゴ「Tsumee」だけに使う丸文字「Zen Maru Gothic」の極太(Google Fonts、SIL OFL 1.1)。
// ロゴは英字だけなので、英字の分(latin)だけを読み込む。className="font-logo" で使う
const zenMaruGothic = Zen_Maru_Gothic({
  weight: "900",
  subsets: ["latin"],
  variable: "--font-zen-maru",
  display: "swap",
});

// タブの文字と、検索結果に出る説明。各ページで title を決めると「ページ名 | サイト名」になる
export const metadata: Metadata = {
  title: { default: SITE_NAME, template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  openGraph: {
    siteName: SITE_NAME,
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ja"
      className={cn(
        "h-full",
        "antialiased",
        zenKakuGothicNew.variable,
        zenMaruGothic.variable,
        "font-sans",
      )}
    >
      <body className="flex min-h-full flex-col">
        <QueryProvider>
          <div className="flex flex-1">
            <Sidebar />
            <div className="flex flex-1 flex-col">{children}</div>
          </div>
        </QueryProvider>
        {/* トーストを出す場所(画面の下)。noname はライトモードだけなので明るい色に固定する */}
        <Toaster theme="light" position="bottom-center" />
        {/* 操作のあとに移動した先で、サーバーが予約したメッセージをトーストで出す */}
        <FlashToast />
        {/* 「本当に〜しますか?」の確認ダイアログ(アプリ全体で1つ。useConfirm() で開く) */}
        <ConfirmDialogHost />
      </body>
    </html>
  );
}
