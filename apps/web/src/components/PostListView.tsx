"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

export type PostListViewMode = "list" | "card";

// 投稿一覧の表示方法(リスト/カード)を、切り替えボタン(PostListViewToggle)と中身(PostItems)で共有する。
// ボタンを押したら、サーバーの返事を待たずにすぐ表示を切り替える(保存は裏で行う)

const PostListViewContext = createContext<{
  view: PostListViewMode;
  setView: (view: PostListViewMode) => void;
} | null>(null);

/**
 * 投稿一覧を囲む。最初の表示方法は、サーバーから受け取ったアカウントの設定(view)にする。
 * 保存が済んでページが作り直され、サーバーの設定が変わったときは、それに合わせる
 */
export function PostListViewProvider({
  view: savedView,
  children,
}: {
  view: PostListViewMode;
  children: ReactNode;
}) {
  const [view, setView] = useState(savedView);
  // サーバーの設定が変わったら、それに合わせる(描画中に前の値と比べて直す、React のおすすめの書き方)
  const [prevSaved, setPrevSaved] = useState(savedView);
  if (savedView !== prevSaved) {
    setPrevSaved(savedView);
    setView(savedView);
  }
  return <PostListViewContext value={{ view, setView }}>{children}</PostListViewContext>;
}

/** 今の表示方法と、それを切り替える関数(PostListViewProvider の中で使う) */
export function usePostListView() {
  const value = useContext(PostListViewContext);
  if (!value) {
    throw new Error("usePostListView は PostListViewProvider の中で使ってください");
  }
  return value;
}
