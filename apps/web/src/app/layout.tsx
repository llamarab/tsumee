import type { Metadata } from "next";
import { Geist, Geist_Mono, JetBrains_Mono, Zen_Kaku_Gothic_New } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import Sidebar from "@/components/Sidebar";
import QueryProvider from "@/components/QueryProvider";
import FlashToast from "@/components/FlashToast";
import ConfirmDialogHost from "@/components/ConfirmDialogHost";
import { Toaster } from "@/components/ui/sonner";
import { cn } from "@/lib/utils";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";

const jetbrainsMono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// 記事のタイトルと本文に使う明朝体「倫明朝」(SIL OFL 1.1、ライセンスは fonts/rinmincho/OFL.txt)
// 使うときは className に "font-article" を付ける
const rinMincho = localFont({
  src: [
    { path: "./fonts/rinmincho/RinMincho-Regular.ttf", weight: "400", style: "normal" },
    { path: "./fonts/rinmincho/RinMincho-Bold.ttf", weight: "700", style: "normal" },
  ],
  variable: "--font-rinmincho",
  display: "swap",
  // 1ファイル約6MBあるので先読みしない。記事を表示・入力する画面でだけ読み込まれる
  preload: false,
  // 読み込みが終わるまで(または失敗したとき)は、端末に入っている明朝体で表示する
  fallback: ["Yu Mincho", "Hiragino Mincho ProN", "serif"],
  adjustFontFallback: false,
});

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
        geistSans.variable,
        geistMono.variable,
        jetbrainsMono.variable,
        rinMincho.variable,
        zenKakuGothicNew.variable,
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
