"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useFormStatus } from "react-dom";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useConfirmStore } from "@/stores/confirmStore";

/**
 * 「本当に〜しますか?」の確認ダイアログ。layout.tsx に1つだけ置く。
 * 中身はストア(stores/confirmStore.ts)の request で決まり、ボタンの側は useConfirm() で開く。
 */
export default function ConfirmDialogHost() {
  const request = useConfirmStore((state) => state.request);
  const closeConfirm = useConfirmStore((state) => state.closeConfirm);
  const pathname = usePathname();
  const [error, setError] = useState<string | null>(null);

  // 別の確認に変わったら、前のエラーを消す
  const [shownRequest, setShownRequest] = useState(request);
  if (request !== shownRequest) {
    setShownRequest(request);
    setError(null);
  }

  // ダイアログはページをまたいで残るので、ページが変わったら閉じる
  // (削除のあとに別のページへ移動したときなど)
  useEffect(() => {
    closeConfirm();
  }, [pathname, closeConfirm]);

  return (
    <AlertDialog
      open={request !== null}
      onOpenChange={(open) => {
        if (!open) closeConfirm();
      }}
    >
      {request && (
        <AlertDialogContent>
          {/*
            確定ボタンに AlertDialogAction を使わないのは、押した瞬間にダイアログが閉じて
            フォームが消え、処理が中断されるおそれがあるため。処理が終わってから閉じる。
          */}
          <form
            action={async (formData) => {
              const result = await request.action(formData);
              if (result?.error) {
                setError(result.error);
                return;
              }
              closeConfirm();
            }}
            className="grid gap-3"
          >
            <AlertDialogHeader>
              <AlertDialogTitle>{request.title}</AlertDialogTitle>
              {request.description && (
                <AlertDialogDescription>{request.description}</AlertDialogDescription>
              )}
            </AlertDialogHeader>
            {request.children}
            {error && (
              <p className="text-sm text-destructive" aria-live="polite">
                {error}
              </p>
            )}
            <AlertDialogFooter>
              <CancelButton />
              <SubmitButton
                label={request.confirmLabel}
                variant={request.confirmVariant ?? "destructive"}
              />
            </AlertDialogFooter>
          </form>
        </AlertDialogContent>
      )}
    </AlertDialog>
  );
}

// useFormStatus は <form> の内側のコンポーネントでしか使えないため分けている
function SubmitButton({ label, variant }: { label: string; variant: "destructive" | "default" }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant={variant} disabled={pending}>
      {pending ? "処理中..." : label}
    </Button>
  );
}

function CancelButton() {
  const { pending } = useFormStatus();
  return (
    <AlertDialogCancel type="button" disabled={pending}>
      キャンセル
    </AlertDialogCancel>
  );
}
