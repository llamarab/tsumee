import type { ReactNode } from "react";
import { create } from "zustand";

// 「本当に〜しますか?」の確認ダイアログを、アプリ全体で1つだけ使うためのストア(Zustand)。
// ダイアログ本体は layout.tsx に1つだけ置いた ConfirmDialogHost で、
// ボタンの側は useConfirm() で中身を渡して開くだけ。
//
//   const confirm = useConfirm();
//   <Button onClick={() => confirm({ title: "削除しますか?", confirmLabel: "削除する", action: deletePost,
//     children: <input type="hidden" name="uuid" value={uuid} /> })}>削除</Button>

type ActionResult = { error?: string };

/** 確認ダイアログに出す中身 */
export type ConfirmRequest = {
  title: ReactNode;
  description?: ReactNode;
  /** 確定ボタンの文言 */
  confirmLabel: string;
  /** 確定ボタンの色。危険な操作でなければ "default" にする(初期値は "destructive") */
  confirmVariant?: "destructive" | "default";
  /**
   * 確定したときに実行する処理(サーバーアクションなど)。ダイアログのフォームの中身が FormData で渡る。
   * { error } を返したときは、ダイアログを閉じずにエラーを表示する
   */
  action: (formData: FormData) => Promise<ActionResult | void>;
  /** フォームに含める hidden input や入力欄など(説明文の下に表示される) */
  children?: ReactNode;
};

type ConfirmState = {
  /** 今開いている確認の中身。null のときはダイアログが閉じている(保持する値はこれ1つ) */
  request: ConfirmRequest | null;
  openConfirm: (request: ConfirmRequest) => void;
  closeConfirm: () => void;
};

export const useConfirmStore = create<ConfirmState>((set) => ({
  request: null,
  openConfirm: (request) => set({ request }),
  closeConfirm: () => set({ request: null }),
}));

/** 確認ダイアログを開く関数を返す(ボタンの側で使う) */
export function useConfirm() {
  return useConfirmStore((state) => state.openConfirm);
}
