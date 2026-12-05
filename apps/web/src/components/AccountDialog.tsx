"use client";

import { useActionState, useEffect, useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { Tick02Icon } from "@hugeicons/core-free-icons";
import { toast } from "sonner";
import { updateUsernameSchema, firstError } from "@noname/shared/validation";
import { LIMITS } from "@noname/shared/limits";
import { deleteAccount, updateUsername, type AccountFormState } from "@/app/account/actions";
import { logoutAction } from "@/app/logout/actions";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import FieldError from "@/components/FieldError";
import { useConfirm } from "@/stores/confirmStore";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

// サイドバーのアイコンを押すと開くポップアップ。
// 上にアカウント情報(名前・メールアドレス)、下に「文言 + 小さなボタン」の行を並べる
// - ユーザー名の変更: このポップアップの中で、名前が入力欄に変わる
// - メールアドレス・パスワードの変更: メイン画面の変更ページへ
// - ログアウト、アカウントの削除(確認ダイアログでパスワードを入れる)
export default function AccountDialog({ username, email }: { username: string; email: string }) {
  // 別のページへ移るときや、削除の確認を出すときに閉じるので、開閉をここで持つ
  const [open, setOpen] = useState(false);
  // ユーザー名を入力欄にしているか
  const [editingName, setEditingName] = useState(false);
  const confirm = useConfirm();

  function confirmDelete() {
    setOpen(false);
    confirm({
      title: "アカウントを削除しますか?",
      description: (
        <>
          あなたが書いた記事は、すべて削除されます。
          作成したグループは、ほかの管理者に引き継がれます(管理者がいないグループがあると削除できません)。
          この操作は取り消せません。
        </>
      ),
      confirmLabel: "削除する",
      action: deleteAccount,
      children: (
        <div className="grid gap-1.5">
          <Label htmlFor="deletePassword">確認のため、パスワードを入力してください</Label>
          <Input
            type="password"
            id="deletePassword"
            name="password"
            autoComplete="current-password"
          />
        </div>
      ),
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        // 閉じたら、ユーザー名の入力欄は元の表示に戻す
        if (!next) setEditingName(false);
      }}
    >
      <DialogTrigger asChild>
        <button aria-label="アカウントと設定" className="cursor-pointer rounded-full">
          <Avatar className="size-9">
            <AvatarFallback className="bg-avatar text-base text-foreground">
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
            登録内容の変更、ログアウト、アカウントの削除ができます
          </DialogDescription>
        </DialogHeader>

        <section className="flex items-center gap-3">
          <Avatar className="size-12">
            <AvatarFallback className="bg-avatar text-lg text-foreground">
              {username.charAt(0)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            {editingName ? (
              <UsernameEditor username={username} onDone={() => setEditingName(false)} />
            ) : (
              <p className="m-0 truncate">{username}</p>
            )}
            <p className="m-0 truncate text-sm text-muted-foreground">{email}</p>
          </div>
        </section>

        <section className="grid gap-2.5 border-t border-border pt-4">
          <MenuRow label="ユーザー名を変更">
            <Button
              type="button"
              variant="outline"
              size="xs"
              aria-label="ユーザー名を変更"
              onClick={() => setEditingName(true)}
              disabled={editingName}
            >
              変更
            </Button>
          </MenuRow>
          <MenuRow label="メールアドレスを変更">
            <Button asChild variant="outline" size="xs">
              <Link
                href="/account/email"
                aria-label="メールアドレスを変更"
                onClick={() => setOpen(false)}
              >
                変更
              </Link>
            </Button>
          </MenuRow>
          <MenuRow label="パスワードを変更">
            <Button asChild variant="outline" size="xs">
              <Link
                href="/account/password"
                aria-label="パスワードを変更"
                onClick={() => setOpen(false)}
              >
                変更
              </Link>
            </Button>
          </MenuRow>
          <MenuRow label="アカウントからログアウト">
            <form action={logoutAction}>
              <Button type="submit" variant="outline" size="xs">
                ログアウト
              </Button>
            </form>
          </MenuRow>
        </section>

        <section className="border-t border-border pt-4">
          <MenuRow label="アカウントを削除">
            <Button
              type="button"
              variant="destructive"
              size="xs"
              aria-label="アカウントを削除"
              onClick={confirmDelete}
            >
              削除
            </Button>
          </MenuRow>
        </section>
      </DialogContent>
    </Dialog>
  );
}

/** 「薄いグレーの文言」と、その横(右端)の小さなボタンの1行 */
function MenuRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-sm text-muted-foreground">{label}</span>
      {children}
    </div>
  );
}

const initialState: AccountFormState = { ok: false, message: "" };

/**
 * ユーザー名の入力欄と、横の小さな確定ボタン。
 * 確定して変えられたら(または Esc で)、元の表示に戻る
 */
function UsernameEditor({ username, onDone }: { username: string; onDone: () => void }) {
  const [state, formAction] = useActionState(updateUsername, initialState);
  const [pending, startTransition] = useTransition();
  const [value, setValue] = useState(username);
  // ブラウザでのチェック(空・長さ)のエラー。サーバーのエラーは state.message
  const [clientError, setClientError] = useState<string | null>(null);
  const [showServerError, setShowServerError] = useState(false);

  useEffect(() => {
    if (state.ok) {
      toast.success(state.message);
      onDone();
    }
    // state が新しくなったとき(アクションが終わるたび)だけ動かす
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  function submit() {
    const parsed = updateUsernameSchema.safeParse({ username: value });
    if (!parsed.success) {
      setClientError(firstError(parsed.error));
      return;
    }
    // 変わっていなければ、送らずに戻す
    if (parsed.data.username === username) {
      onDone();
      return;
    }
    const formData = new FormData();
    formData.set("username", parsed.data.username);
    setShowServerError(true);
    startTransition(() => formAction(formData));
  }

  const error =
    clientError ?? (showServerError && !state.ok && state.message ? state.message : null);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      noValidate
      className="grid gap-1"
    >
      <div className="flex items-center gap-1.5">
        <Label htmlFor="accountUsername" className="sr-only">
          新しいユーザー名
        </Label>
        <Input
          id="accountUsername"
          value={value}
          maxLength={LIMITS.username}
          autoFocus
          className="h-7 px-2"
          aria-invalid={!!error}
          aria-describedby="accountUsername-error"
          onChange={(e) => {
            setValue(e.target.value);
            setClientError(null);
            setShowServerError(false);
          }}
          onKeyDown={(e) => {
            // Esc はポップアップを閉じずに、入力だけやめる
            if (e.key === "Escape") {
              e.preventDefault();
              e.stopPropagation();
              onDone();
            }
          }}
        />
        <Button
          type="submit"
          size="icon-xs"
          aria-label="ユーザー名を確定"
          title="確定"
          disabled={pending}
        >
          <HugeiconsIcon icon={Tick02Icon} />
        </Button>
      </div>
      <FieldError id="accountUsername-error" message={error ?? undefined} />
    </form>
  );
}
