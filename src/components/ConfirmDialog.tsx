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

type ActionResult = { error?: string };

type Props = {
  /**
   * ダイアログを開くボタン(<Button> などを渡す)。
   * メニューの項目から開くときなどは省略し、open / onOpenChange で開閉する
   */
  trigger?: ReactNode;
  /** 外から開閉するときに使う(trigger を使う場合は不要) */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  /** 確定ボタンの文言 */
  confirmLabel: string;
  /** 確定ボタンの色。危険な操作でなければ "default" にする */
  confirmVariant?: "destructive" | "default";
  /**
   * 確定時に実行するサーバーアクション。
   * { error } を返した場合はダイアログを閉じずにエラーを表示する
   */
  action: (formData: FormData) => Promise<ActionResult | void>;
  /** フォームに含める hidden input や入力欄など(説明文の下に表示される) */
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
  open: controlledOpen,
  onOpenChange,
}: Props) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const open = controlledOpen ?? uncontrolledOpen;

  function handleOpenChange(next: boolean) {
    setUncontrolledOpen(next);
    onOpenChange?.(next);
    // 開き直したときに前回のエラーが残らないようにする
    if (!next) setError(null);
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      {trigger && <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>}
      <AlertDialogContent>
        {/*
          確定ボタンに AlertDialogAction を使わないのは、押した瞬間にダイアログが閉じて
          フォームが消え、処理が中断されるおそれがあるため。処理が終わってから閉じる。
        */}
        <form
          action={async (formData) => {
            const result = await action(formData);
            if (result?.error) {
              setError(result.error);
              return;
            }
            handleOpenChange(false);
          }}
          className="grid gap-3"
        >
          <AlertDialogHeader>
            <AlertDialogTitle>{title}</AlertDialogTitle>
            {description && (
              <AlertDialogDescription>{description}</AlertDialogDescription>
            )}
          </AlertDialogHeader>
          {children}
          {error && (
            <p className="text-sm text-destructive" aria-live="polite">
              {error}
            </p>
          )}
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
