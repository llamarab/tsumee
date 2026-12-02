"use client";

import { useActionState, useRef, useState, type FormEvent } from "react";
import { createPost, type CreatePostState } from "@/lib/postActions";
import { disablePrivatePostConfirm } from "@/lib/userSettingsActions";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import GroupPicker from "@/components/GroupPicker";
import { LIMITS } from "@noname/shared/limits";
import { cn } from "cn";
import {
  articleBodyText,
  articleTitleField,
  articleTitleText,
  articleField,
} from "@/lib/articleStyles";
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
          // 「投稿先」ボタンを押すと、参加しているグループをタイルで選べる(右寄せ)
          <div className="flex min-w-0 justify-end">
            <GroupPicker
              name="groupIds"
              groups={groups.map((g) => ({ id: String(g.id), name: g.name }))}
              defaultSelected={values?.groupIds}
            />
          </div>
        )}
        {/*
          タイトルと本文は、投稿ページと同じ文字の見た目(articleStyles)にしている。
          書いている途中から、投稿後に近い見え方になる。
          見出しは画面には出さず(読み上げ用に残す)、入力欄の中の薄い文字で示す
        */}
        <div>
          <Label htmlFor="title" className="sr-only">
            タイトル
          </Label>
          <Input
            id="title"
            name="title"
            required
            maxLength={LIMITS.postTitle}
            placeholder="タイトル"
            className={cn(articleTitleField, articleTitleText)}
            defaultValue={values?.title}
          />
        </div>
        <div>
          <Label htmlFor="body" className="sr-only">
            本文
          </Label>
          {/* 書いた分だけ縦に伸びる。何も書いていなくても、ある程度の高さは取っておく */}
          <Textarea
            id="body"
            name="body"
            required
            maxLength={LIMITS.postBody}
            placeholder="本文"
            className={cn(articleField, articleBodyText, "min-h-72")}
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
