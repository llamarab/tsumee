"use client";

import {
  useActionState,
  useEffect,
  useRef,
  useState,
  useTransition,
  type BaseSyntheticEvent,
} from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type * as z from "zod";
import { toast } from "sonner";
import { postFieldsSchema } from "@noname/shared/validation";
import { LIMITS } from "@noname/shared/limits";
import { cn } from "cn";
import { createPost, type CreatePostState } from "@/lib/postActions";
import { disablePrivatePostConfirm } from "@/lib/userSettingsActions";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import FieldError from "@/components/FieldError";
import GroupPicker from "@/components/GroupPicker";
import { useIsClient, useLocalStorage } from "@/hooks/useLocalStorage";
import { useDebouncedCallback } from "@/hooks/useDebouncedCallback";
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

type FormInput = z.input<typeof postFieldsSchema>;
type FormOutput = z.output<typeof postFieldsSchema>;

/** 書きかけの下書き(localStorage に保存する) */
type Draft = { title: string; body: string };
const emptyDraft: Draft = { title: "", body: "" };
/** 下書きを保存するのは、入力が止まってからこの時間(ミリ秒)たったとき */
const DRAFT_SAVE_DELAY = 500;

// /home の書く欄は、マウスを乗せても枠(下線)の色を変えない(書くことに集中できるように)。
// 入力欄の部品が持つ「ホバーでテラコッタの枠」を、ふだんの灰色で上書きする
const noHoverBorder = "hover-frame:border-neutral-300";

export default function HomePostForm({
  userId,
  groups,
  confirmPrivatePost,
}: {
  /** 下書きの保存先をアカウントごとに分けるのに使う */
  userId: string;
  groups: { id: number; name: string }[];
  /** 投稿先を選ばずに投稿するとき、確認ダイアログを出すか(アカウントの設定) */
  confirmPrivatePost: boolean;
}) {
  // サーバーアクション(投稿)の結果。サーバーでしか分からないエラーが入る
  const [state, formAction] = useActionState(createPost, initialState);
  const [pending, startTransition] = useTransition();

  // 入力チェックはブラウザで先に行う(React Hook Form + zod。ルールと文はサーバーと同じ)。
  // React Hook Form で送るとフォームが空に戻らないので、サーバーでエラーになっても書いた内容が残る
  const {
    register,
    handleSubmit,
    clearErrors,
    reset,
    subscribe,
    formState: { errors },
  } = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(postFieldsSchema),
    // チェックしてエラーを出すのは、ボタンを押したときだけ(入力中や欄を離れたときはチェックしない)。
    // 出たエラーは、その欄に入力したら消す(下の register の onChange)
    mode: "onSubmit",
    reValidateMode: "onSubmit",
    defaultValues: emptyDraft,
  });

  // 投稿先を選ばずに投稿しようとしたときの確認ダイアログ。
  // 送る中身を取っておき(「非公開で投稿する」で送る)、中身があるあいだダイアログを開く
  const [pendingFormData, setPendingFormData] = useState<FormData | null>(null);
  const [dontShowAgain, setDontShowAgain] = useState(false);
  // 「次回から表示しない」を選んだら、ページを読み直さなくてもすぐに出なくなるようにする
  const [shouldConfirm, setShouldConfirm] = useState(confirmPrivatePost);

  // 書きかけのタイトルと本文を localStorage に保存しておき、次に開いたときに戻す。
  // 同じブラウザで別のアカウントに切り替えても混ざらないよう、キーにユーザー ID を入れる。
  // 投稿先のグループは毎回選び直すものなので保存しない
  const [draft, setDraft, removeDraft] = useLocalStorage<Draft>(
    `noname:post-draft:${userId}`,
    emptyDraft,
  );
  // 保存は入力のたびではなく、入力が止まってから(Debounce)
  const saveDraft = useDebouncedCallback((next: Draft) => {
    if (next.title === "" && next.body === "") {
      removeDraft();
    } else {
      setDraft(next);
    }
  }, DRAFT_SAVE_DELAY);
  // 最初の HTML(サーバー)では localStorage を読めないので、ブラウザに来てから下書きを入れる
  const isClient = useIsClient();

  // ブラウザに来たら1回だけ、保存してある下書きを入力欄に入れて、トーストで知らせる
  const restoredRef = useRef(false);
  useEffect(() => {
    if (!isClient || restoredRef.current) return;
    restoredRef.current = true;
    if (draft.title !== "" || draft.body !== "") {
      reset(draft);
      toast.info("下書きを復元しました", { id: "post-draft-restored" });
    }
  }, [isClient, draft, reset]);

  // 入力が変わるたびに、下書きの保存を予約する
  useEffect(() => {
    return subscribe({
      formState: { values: true },
      callback: ({ values }) => {
        saveDraft.run({ title: values.title ?? "", body: values.body ?? "" });
      },
    });
  }, [subscribe, saveDraft]);

  // 投稿に失敗して戻ってきたときは、送る前に消した下書きを保存し直す
  useEffect(() => {
    if (state.values) {
      setDraft({ title: state.values.title, body: state.values.body });
    }
  }, [state.values, setDraft]);

  // 投稿する。待っている保存を取り消して、下書きを消す
  // (失敗して戻ってきたときは、上の useEffect で保存し直す)
  function send(formData: FormData) {
    saveDraft.cancel();
    removeDraft();
    startTransition(() => formAction(formData));
  }

  // タイトル・本文のチェックが通ったときだけ呼ばれる。
  // 投稿先(GroupPicker の hidden input)も含めて、フォームの中身をそのまま送る
  function onValid(_values: FormOutput, e?: BaseSyntheticEvent) {
    const form = e?.target;
    if (!(form instanceof HTMLFormElement)) return;
    const formData = new FormData(form);

    // グループに参加しているのに投稿先を1つも選んでいないときは、送る前に確認する。
    // (参加していない人は、フォームの上に非公開になる旨を出しているので確認しない)
    if (shouldConfirm && groups.length > 0 && formData.getAll("groupIds").length === 0) {
      setDontShowAgain(false);
      setPendingFormData(formData);
      return;
    }
    send(formData);
  }

  async function handleConfirm() {
    if (dontShowAgain) {
      setShouldConfirm(false);
      await disablePrivatePostConfirm();
    }
    const formData = pendingFormData;
    setPendingFormData(null);
    if (formData) send(formData);
  }

  return (
    <>
      {/* ブラウザ標準のチェック(吹き出し)は使わず、入力欄の下に自分の文を出す(noValidate) */}
      <form onSubmit={handleSubmit(onValid)} noValidate className="grid gap-4">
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
            />
          </div>
        )}
        {/*
          タイトルと本文は、投稿ページと同じ文字の見た目(articleStyles)にしている。
          書いている途中から、投稿後に近い見え方になる。
          見出しは画面には出さず(読み上げ用に残す)、入力欄の中の薄い文字で示す
        */}
        <div className="grid gap-1.5">
          <Label htmlFor="title" className="sr-only">
            タイトル
          </Label>
          <Input
            id="title"
            maxLength={LIMITS.postTitle}
            placeholder="タイトル"
            className={cn(articleTitleField, articleTitleText, noHoverBorder)}
            aria-invalid={!!errors.title}
            aria-describedby="title-error"
            {...register("title", { onChange: () => clearErrors("title") })}
          />
          <FieldError id="title-error" message={errors.title?.message} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="body" className="sr-only">
            本文
          </Label>
          {/* 書いた分だけ縦に伸びる。何も書いていなくても、ある程度の高さは取っておく */}
          <Textarea
            id="body"
            maxLength={LIMITS.postBody}
            placeholder="本文"
            className={cn(articleField, articleBodyText, "min-h-72", noHoverBorder)}
            aria-invalid={!!errors.body}
            aria-describedby="body-error"
            {...register("body", { onChange: () => clearErrors("body") })}
          />
          <FieldError id="body-error" message={errors.body?.message} />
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

      <AlertDialog
        open={pendingFormData !== null}
        onOpenChange={(open) => {
          if (!open) setPendingFormData(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>非公開で投稿しますか?</AlertDialogTitle>
            <AlertDialogDescription>
              投稿先が選ばれていません。
              <br />
              あなたのみ閲覧可能な投稿になります。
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
            {/*
              このボタンだけは、メインのボタンのカプセル形・厚み・弾む動きを付けず、
              前の見た目(角の少し丸い四角で、押すと 1px 沈む)にしておく
            */}
            <Button
              type="button"
              onClick={handleConfirm}
              className="rounded-md shadow-none transition-all duration-150 ease-out active:duration-150 active:not-aria-[haspopup]:translate-y-px"
            >
              投稿する
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
