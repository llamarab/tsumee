"use client";

import { useActionState, useRef, useState, type FormEvent } from "react";
import { createPost, type CreatePostState } from "@/lib/postActions";
import { disablePrivatePostConfirm } from "@/lib/userSettingsActions";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { GroupToggleCheckbox } from "@/components/GroupToggleCheckbox";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const initialState: CreatePostState = { message: "" };

export default function HomePostForm({
  groups,
  confirmPrivatePost,
}: {
  groups: { id: number; name: string }[];
  /** 投稿先を選ばずに投稿するとき、確認ダイアログを出すか(アカウントの設定) */
  confirmPrivatePost: boolean;
}) {
  const [state, formAction, pending] = useActionState(createPost, initialState);
  const values = state.values;

  const formRef = useRef<HTMLFormElement>(null);
  // 確認ダイアログで「投稿する」を押したあとの送信では、もう一度ダイアログを出さない
  const skipConfirmRef = useRef(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [dontShowAgain, setDontShowAgain] = useState(false);
  // 「次回から表示しない」を選んだら、ページを読み直さなくてもすぐに出なくなるようにする
  const [shouldConfirm, setShouldConfirm] = useState(confirmPrivatePost);

  // グループに参加しているのに投稿先を1つも選んでいないときは、送信を止めて確認する。
  // (参加していない人は、フォームの上に非公開になる旨を出しているので確認しない)
  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    if (skipConfirmRef.current || !shouldConfirm || groups.length === 0) return;
    const selected = new FormData(e.currentTarget).getAll("groupIds");
    if (selected.length === 0) {
      e.preventDefault();
      setDontShowAgain(false);
      setIsConfirmOpen(true);
    }
  }

  async function handleConfirm() {
    if (dontShowAgain) {
      setShouldConfirm(false);
      await disablePrivatePostConfirm();
    }
    setIsConfirmOpen(false);
    // requestSubmit は submit イベントをその場で起こすので、その間だけ確認を飛ばす
    skipConfirmRef.current = true;
    formRef.current?.requestSubmit();
    skipConfirmRef.current = false;
  }

  return (
    <>
      {/*
        送信後、React はフォームを空に戻してしまう。エラーで戻ったときは attempt が変わるので、
        key を変えてフォームを作り直し、送った内容(values)を初期値として入れ直す
      */}
      <form
        key={state.attempt ?? 0}
        ref={formRef}
        action={formAction}
        onSubmit={handleSubmit}
        className="grid gap-4"
      >
        {groups.length === 0 ? (
          // 参加中のグループが無いときは投稿先を選べないので、非公開になることを伝える
          <p className="m-0 text-sm text-muted-foreground">
            グループに参加していないので、この記事はあなただけが見られる非公開の投稿になります。
            グループに参加したあと、記事の「公開範囲を変更」から公開できます。
          </p>
        ) : (
          // 複数のチェックボックスをまとめる見出しなので label ではなく fieldset + legend を使う
          <fieldset>
            <legend className="text-xs/relaxed font-medium leading-none mb-1.5">投稿先グループ(複数選択可)</legend>
            <div className="flex flex-wrap gap-2">
              {groups.map((g) => (
                <GroupToggleCheckbox
                  key={g.id}
                  name="groupIds"
                  value={String(g.id)}
                  label={g.name}
                  defaultChecked={values?.groupIds.includes(String(g.id))}
                />
              ))}
            </div>
          </fieldset>
        )}
        <div className="grid gap-1.5">
          <Label htmlFor="title">タイトル</Label>
          <Input
            id="title"
            name="title"
            required
            maxLength={255}
            className="font-article"
            defaultValue={values?.title}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="body">本文</Label>
          <Textarea
            id="body"
            name="body"
            required
            rows={6}
            className="font-article"
            defaultValue={values?.body}
          />
        </div>
        {state?.message && (
          <p className="text-sm text-destructive" aria-live="polite">
            {state.message}
          </p>
        )}
        <Button type="submit" disabled={pending}>
          {pending ? "投稿中..." : "投稿する"}
        </Button>
      </form>

      <AlertDialog open={isConfirmOpen} onOpenChange={setIsConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>非公開で投稿しますか?</AlertDialogTitle>
            <AlertDialogDescription>
              投稿先のグループが選ばれていません。このまま投稿すると、あなただけが見られる非公開の投稿になります。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="flex items-center gap-2">
            <Checkbox
              id="dont-show-private-confirm"
              checked={dontShowAgain}
              onCheckedChange={(checked) => setDontShowAgain(checked === true)}
            />
            <Label htmlFor="dont-show-private-confirm" className="font-normal">
              次回から表示しない
            </Label>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>戻る</AlertDialogCancel>
            <Button type="button" onClick={handleConfirm}>
              非公開で投稿する
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
