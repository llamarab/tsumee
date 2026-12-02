"use client";

import { useActionState } from "react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { updatePost, type UpdatePostState } from "./actions";
import PageContainer from "@/components/PageContainer";
import { LIMITS } from "@noname/shared/limits";
import {
  articleBodyText,
  articleField,
  articleTitleField,
  articleTitleText,
} from "@/lib/articleStyles";

const initialState: UpdatePostState = { message: "" };

export default function EditPostForm({
  uuid,
  title,
  body,
}: {
  uuid: string;
  title: string;
  body: string;
}) {
  const [state, formAction, pending] = useActionState(updatePost, initialState);
  // エラーで戻ったときは、書き直した内容を入れ直す(無ければ元の記事の内容)
  const values = state.values ?? { title, body };

  return (
    <PageContainer size="wide">
      <h1>投稿を編集</h1>
      {/*
        /home の投稿フォームと同じく、タイトルと本文は投稿ページと同じ文字の見た目(articleStyles)にしている。
        見出しは画面には出さず(読み上げ用に残す)、入力欄の中の薄い文字で示す
      */}
      {/*
        送信後、React はフォームを元の内容に戻してしまう。エラーで戻ったときは attempt が変わるので、
        key を変えてフォームを作り直し、書き直した内容(values)を初期値として入れ直す
      */}
      <form key={state.attempt ?? 0} action={formAction} className="grid gap-4">
        <input type="hidden" name="uuid" value={uuid} />
        <div>
          <Label htmlFor="title" className="sr-only">
            タイトル
          </Label>
          <Input
            type="text"
            id="title"
            name="title"
            defaultValue={values.title}
            required
            maxLength={LIMITS.postTitle}
            placeholder="タイトル"
            className={cn(articleTitleField, articleTitleText)}
          />
        </div>
        <div>
          <Label htmlFor="body" className="sr-only">
            本文
          </Label>
          {/* 書いた分だけ縦に伸びる。短い本文でも、ある程度の高さは取っておく */}
          <Textarea
            id="body"
            name="body"
            defaultValue={values.body}
            required
            maxLength={LIMITS.postBody}
            placeholder="本文"
            className={cn(articleField, articleBodyText, "min-h-72")}
          />
        </div>
        {state?.message && (
          <p className="text-sm text-destructive" aria-live="polite">
            {state.message}
          </p>
        )}
        <Button type="submit" disabled={pending}>
          {pending ? "更新中..." : "更新する"}
        </Button>
      </form>
    </PageContainer>
  );
}
