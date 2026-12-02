"use client";

import { useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";

/**
 * React Query を使えるようにする。layout.tsx でアプリ全体を包む。
 *
 * React Query はブラウザ側でデータを取る(CSR)ときに使う。
 * ふだんのページ表示は今までどおり Server Components(SSR)で、
 * 「開いたときだけ欲しいデータ」(メンバー一覧など)を React Query で取る。
 */
export default function QueryProvider({ children }: { children: ReactNode }) {
  // QueryClient(取ったデータのキャッシュを持つもの)は、画面を描き直すたびに作り直さないよう、
  // useState で最初の1回だけ作る
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // 取ってから30秒は「新しい」とみなし、ダイアログを開き直しても取りに行かない
            staleTime: 30 * 1000,
            // 失敗したときの再試行は1回だけ(既定の3回だと、エラー表示が出るまで時間がかかる)
            retry: 1,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      {/* 開発中だけ、画面の隅にキャッシュの中身を見られるボタンが出る(本番のビルドには含まれない) */}
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}
