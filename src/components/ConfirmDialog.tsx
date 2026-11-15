"use client";

import { useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

type Props = {
  /** ダイアログを開くボタン(<Button> などを渡す) */
  trigger: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  /** 確定ボタンの文言 */
  confirmLabel: string;
  /** 確定ボタンの色。危険な操作でなければ "default" にする */
  confirmVariant?: "destructive" | "default";
  /** 確定時に実行するサーバーアクション */
  action: (formData: FormData) => Promise<void>;
  /** フォームに含める hidden input など */
  children?: ReactNode;
};

/**
 * 「本当に〜しますか?」と確認してからフォームを送信する共通ダイアログ。
 */
export default function ConfirmDialog({
  trigger,
  title,
  description,
  confirmLabel,
  confirmVariant = "destructive",
  action,
  children,
}: Props) {
  const [open, setOpen] = useState(false);

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>
      <AlertDialogContent>
        {/*
          確定ボタンに AlertDialogAction を使わないのは、押した瞬間にダイアログが閉じて
          フォームが消え、処理が中断されるおそれがあるため。処理が終わってから閉じる。
        */}
        <form
          action={async (formData) => {
            await action(formData);
            setOpen(false);
          }}
          className="grid gap-3"
        >
          {children}
          <AlertDialogHeader>
            <AlertDialogTitle>{title}</AlertDialogTitle>
            {description && (
              <AlertDialogDescription>{description}</AlertDialogDescription>
            )}
          </AlertDialogHeader>
          <AlertDialogFooter>
            <CancelButton />
            <SubmitButton label={confirmLabel} variant={confirmVariant} />
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}

// useFormStatus は <form> の内側のコンポーネントでしか使えないため分けている
function SubmitButton({
  label,
  variant,
}: {
  label: string;
  variant: "destructive" | "default";
}) {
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
