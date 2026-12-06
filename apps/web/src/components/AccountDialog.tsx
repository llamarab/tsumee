"use client";

import { useActionState, useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { Camera01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { toast } from "sonner";
import { updateUsernameSchema, firstError } from "@noname/shared/validation";
import { LIMITS } from "@noname/shared/limits";
import {
  deleteAccount,
  removeAvatar,
  updateAvatar,
  updateUsername,
  type AccountFormState,
} from "@/app/account/actions";
import { logoutAction } from "@/app/logout/actions";
import AvatarCropDialog from "@/components/AvatarCropDialog";
import UserAvatar from "@/components/UserAvatar";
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
// - アイコン: 押すと写真を選べる。選んだら、丸い枠で使う部分を決める(AvatarCropDialog)
// - ユーザー名の変更: このポップアップの中で、名前が入力欄に変わる
// - メールアドレスの変更: メイン画面の変更ページへ
// - ログアウト、アカウントの削除(確認ダイアログで、自分のユーザー名を入れる)
export default function AccountDialog({
  userId,
  username,
  email,
  avatar,
}: {
  userId: string;
  username: string;
  email: string;
  /** アイコンの写真の版(写真がなければ null) */
  avatar: string | null;
}) {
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
          書いた記事はすべて削除され、元に戻せません。
          <br />
          作成したグループは、ほかの管理者に引き継がれます（管理者がいないと削除できません）。
        </>
      ),
      confirmLabel: "削除する",
      action: deleteAccount,
      children: (
        <div className="grid gap-1.5">
          <Label htmlFor="deleteUsername">
            確認のため、ユーザー名「{username}」を入力してください
          </Label>
          <Input type="text" id="deleteUsername" name="username" autoComplete="off" />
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
          <UserAvatar
            className="size-9"
            userId={userId}
            name={username}
            avatar={avatar}
            fallbackClassName="text-base"
          />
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
          <AvatarPicker userId={userId} username={username} avatar={avatar} />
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
          {avatar && (
            <MenuRow label="アイコンの写真を外す">
              <RemoveAvatarButton />
            </MenuRow>
          )}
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

/**
 * ポップアップの中の大きなアイコン。押すと写真を選べて、選んだら切り取りの画面を開く
 * (右下のカメラの印で、押せることが分かるようにする)
 */
function AvatarPicker({
  userId,
  username,
  avatar,
}: {
  userId: string;
  username: string;
  avatar: string | null;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  // 切り取りの画面に出す写真(ブラウザの中だけの URL)。null なら閉じている
  const [imageUrl, setImageUrl] = useState<string | null>(null);

  async function pick(file: File | undefined) {
    if (!file) return;
    if (file.size > LIMITS.avatarSourceBytes) {
      toast.error("写真が大きすぎます(10MB まで)");
      return;
    }
    const url = URL.createObjectURL(file);
    // ブラウザが読めない画像(パソコンの HEIC など)は、切り取りの画面を開く前に知らせる
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
    } catch {
      URL.revokeObjectURL(url);
      toast.error("この画像は読み込めませんでした。JPEG・PNG・WebP の画像を選んでください");
      return;
    }
    setImageUrl(url);
  }

  function close() {
    if (imageUrl) URL.revokeObjectURL(imageUrl);
    setImageUrl(null);
  }

  async function save(image: Blob) {
    const formData = new FormData();
    formData.set("avatar", image);
    const result = await updateAvatar(formData);
    if (!result.ok) {
      toast.error(result.message);
      return false;
    }
    toast.success(result.message);
    return true;
  }

  return (
    <>
      <button
        type="button"
        aria-label="アイコンの写真を選ぶ"
        title="アイコンの写真を選ぶ"
        className="group/pick relative shrink-0 cursor-pointer rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        onClick={() => inputRef.current?.click()}
      >
        <UserAvatar
          className="size-12"
          userId={userId}
          name={username}
          avatar={avatar}
          fallbackClassName="text-lg"
        />
        <span className="absolute -right-0.5 -bottom-0.5 flex size-5 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition-colors group-hover/pick:text-foreground">
          <HugeiconsIcon icon={Camera01Icon} className="size-3" />
        </span>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        data-testid="avatar-file"
        onChange={(e) => {
          void pick(e.target.files?.[0]);
          // 同じ写真をもう一度選んでも、選び直したことになるように空に戻す
          e.target.value = "";
        }}
      />
      <AvatarCropDialog imageUrl={imageUrl} onClose={close} onSave={save} />
    </>
  );
}

/** アイコンの写真を外す小さなボタン */
function RemoveAvatarButton() {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      type="button"
      variant="outline"
      size="xs"
      aria-label="アイコンの写真を外す"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await removeAvatar();
          if (result.ok) toast.success(result.message);
          else toast.error(result.message);
        })
      }
    >
      外す
    </Button>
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
