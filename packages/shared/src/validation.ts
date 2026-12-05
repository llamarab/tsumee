import * as z from "zod";
import { LIMITS } from "./limits";

// サーバーで受け取った入力をチェックするルール(スキーマ)をここにまとめる。
// フォームの値はブラウザ側で書き換えられたり、Server Action を直接呼ばれたりするので、
// DB に渡す前に必ずここでチェックする。
// (API を分けるときは、このファイルをフロントと API の両方から使う)

const INVALID = "入力内容が正しくありません";

// 前後の空白を除いた、必須の文字列
function requiredText(label: string, max: number) {
  return z
    .string(INVALID)
    .trim()
    .min(1, `${label}を入力してください`)
    .max(max, `${label}は${max}文字以内で入力してください`);
}

// 前後の空白を除いた、任意の文字列(空なら null にする)
function optionalText(label: string, max: number) {
  return z
    .string(INVALID)
    .trim()
    .max(max, `${label}は${max}文字以内で入力してください`)
    .transform((value) => value || null);
}

// 数字の文字列で届く ID("12" など)を、正の整数にする。
// JavaScript の number で正確に扱える範囲(15桁まで)に限る
const id = z
  .string(INVALID)
  .regex(/^[1-9][0-9]{0,14}$/, INVALID)
  .transform(Number);

// ユーザー ID は Prisma で BigInt として扱っているので、BigInt にする
const userId = z
  .string(INVALID)
  .regex(/^[1-9][0-9]{0,18}$/, INVALID)
  .transform((value) => BigInt(value));

// 複数選択の ID(チェックボックス)。重複は1つにまとめる
const idList = z.array(id).transform((ids) => [...new Set(ids)]);

const postUuid = z.uuid(INVALID);

// 招待コード(crypto.randomBytes(8) を16進数にした16文字)
const inviteCode = z.string(INVALID).regex(/^[0-9a-f]{16}$/, INVALID);

const groupName = requiredText("グループ名", LIMITS.groupName);
const groupDescription = optionalText("グループの説明", LIMITS.groupDescription);
const postTitle = requiredText("タイトル", LIMITS.postTitle);
const postBody = requiredText("本文", LIMITS.postBody);

const username = requiredText("ユーザー名", LIMITS.username);
const email = requiredText("メールアドレス", LIMITS.email).pipe(
  z.email("メールアドレスの形式が正しくありません"),
);
// パスワードは空白も含めてそのまま使う(trim しない)
const newPassword = z
  .string(INVALID)
  .min(LIMITS.passwordMin, `パスワードは${LIMITS.passwordMin}文字以上にしてください`)
  .max(LIMITS.passwordMax, `パスワードは${LIMITS.passwordMax}文字以内にしてください`);
// 本人の確認に入れてもらう、今のパスワード(ルールは見せず、空かどうかだけ確かめる)
const currentPassword = z.string(INVALID).min(1, "今のパスワードを入力してください");

export const signupSchema = z.object({ username, email, password: newPassword });

// アカウント登録の画面用(ブラウザでのチェック。React Hook Form で使う)。
// signupSchema に確認用のパスワードを足し、一致しているかを確かめる。
// 確認用のパスワードはサーバーには送らないので、API は signupSchema を使う
export const signupFormSchema = signupSchema
  .extend({
    passwordConfirm: z.string(INVALID).min(1, "確認用のパスワードを入力してください"),
  })
  .refine((data) => data.password === data.passwordConfirm, {
    message: "パスワードが一致しません",
    path: ["passwordConfirm"],
  });

// ---- 登録の認証コード(メールアドレスの確認) ----

// 仮登録の目印(crypto.randomBytes(32) を16進数にした64文字)
export const signupTokenSchema = z.string(INVALID).regex(/^[0-9a-f]{64}$/, INVALID);

// メールで届いた認証コード(6桁の数字)。全角の数字や前後の空白は、入力しやすさのために受け付ける
export const signupCodeSchema = z
  .string(INVALID)
  .trim()
  .transform((value) =>
    value.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)),
  )
  .pipe(
    z
      .string()
      .min(1, "認証コードを入力してください")
      .regex(/^[0-9]{6}$/, "認証コードは6桁の数字で入力してください"),
  );

// コードの確認(API で使う)
export const verifySignupSchema = z.object({
  token: signupTokenSchema,
  code: signupCodeSchema,
});

// コードの再送(API で使う)
export const resendSignupCodeSchema = z.object({ token: signupTokenSchema });

// コード入力の画面用(ブラウザでのチェック。React Hook Form で使う)
export const signupCodeFormSchema = z.object({ code: signupCodeSchema });

// ---- 登録内容の変更・アカウントの削除 ----

export const updateUsernameSchema = z.object({ username });

// パスワードの変更(API で使う)
export const changePasswordSchema = z.object({ currentPassword, newPassword });

// パスワードの変更の画面用。確認用のパスワードを足し、一致しているかを確かめる
export const changePasswordFormSchema = changePasswordSchema
  .extend({
    newPasswordConfirm: z.string(INVALID).min(1, "確認用のパスワードを入力してください"),
  })
  .refine((data) => data.newPassword === data.newPasswordConfirm, {
    message: "パスワードが一致しません",
    path: ["newPasswordConfirm"],
  });

// メールアドレスの変更(新しいアドレスに認証コードを送る)
export const changeEmailSchema = z.object({ email, password: currentPassword });

// メールアドレスの変更の認証コード
export const emailChangeCodeSchema = z.object({ code: signupCodeSchema });

// アカウントの削除(本人の確認にパスワードを入れてもらう)
export const deleteAccountSchema = z.object({ password: currentPassword });

// ログインでは形式や長さのルールを見せない(ルールを推測されないように、必須だけ確認する)
const LOGIN_REQUIRED = "メールアドレスとパスワードを入力してください";
export const loginSchema = z.object({
  email: z.string(INVALID).trim().min(1, LOGIN_REQUIRED),
  password: z.string(INVALID).min(1, LOGIN_REQUIRED),
});

export const createGroupSchema = z.object({
  name: groupName,
  description: groupDescription,
});

export const updateGroupSchema = z.object({
  groupId: id,
  name: groupName,
  description: groupDescription,
});

export const createPostSchema = z.object({
  title: postTitle,
  body: postBody,
  groupIds: idList,
});

// 投稿のタイトルと本文だけ(ブラウザでのチェック。/home の投稿フォームと記事の編集フォームで使う)
export const postFieldsSchema = createPostSchema.pick({ title: true, body: true });

export const updatePostSchema = z.object({
  uuid: postUuid,
  title: postTitle,
  body: postBody,
});

export const updateVisibilitySchema = z.object({
  uuid: postUuid,
  groupIds: idList,
});

// ---- ボタンだけで送信する操作 ----
// ユーザーが手で入力する値ではないので、おかしな値が来たら parseOrThrow で止める

export const groupIdSchema = z.object({ groupId: id });

// Server Action を引数で直接呼ぶ場合(招待リンクの作成)
export const groupIdArgSchema = z.int(INVALID).positive(INVALID);

export const memberActionSchema = z.object({
  groupId: id,
  userId,
});

export const setAdminRoleSchema = z.object({
  groupId: id,
  userId,
  role: z.enum(["admin", "member"], INVALID),
});

export const deleteGroupSchema = z.object({
  groupId: id,
  // 確認用のグループ名(メンバーが作成者だけのときは入力欄が無いので、空でもよい)。
  // ユーザーが手で入力する値なので、長さで弾かず、actions 側で「一致しません」と案内する
  // (グループ名と比べるだけで、DB には保存しない)
  confirmName: z.string(INVALID).trim().optional().default(""),
});

export const postUuidSchema = z.object({ uuid: postUuid });

// 外すグループを選び忘れた(0個)場合は、actions 側でダイアログにメッセージを出す
export const removePostFromGroupsSchema = z.object({
  uuid: postUuid,
  groupIds: idList,
});

export const joinGroupSchema = z.object({ code: inviteCode });

// 投稿の検索キーワード(?q=)。前後の空白を除く。空なら検索しない
export const postSearchQuerySchema = z
  .string(INVALID)
  .trim()
  .max(LIMITS.searchQuery, `検索キーワードは${LIMITS.searchQuery}文字以内で入力してください`);

// 投稿一覧のページ分け(?cursor= / ?limit=)。
// cursor は「この記事の続きから」の記事の uuid(無ければ最初から)。limit は1回に返す件数(1〜50、無ければ20)
export const postPageSchema = z.object({
  cursor: postUuid.optional(),
  limit: z
    .string(INVALID)
    .regex(/^[1-9][0-9]{0,2}$/, INVALID)
    .transform(Number)
    .pipe(z.number().max(LIMITS.postPageMax, INVALID))
    .default(LIMITS.postPageSize),
});

export const postListViewSchema = z.enum(["list", "card"], INVALID);

// ユーザーの設定の変更(変える項目だけを送る)
// - postListView:投稿一覧の表示方法
// - confirmPrivatePost:投稿先を選ばずに投稿するときの確認ダイアログを出すか
export const updateSettingsSchema = z
  .object({
    postListView: postListViewSchema.optional(),
    confirmPrivatePost: z.boolean(INVALID).optional(),
  })
  .refine((v) => v.postListView !== undefined || v.confirmPrivatePost !== undefined, INVALID);

// ---- URL に含まれる値(/groups/[id] など) ----

export const groupIdParam = id;
export const postUuidParam = postUuid;
export const inviteCodeParam = inviteCode;

// チェックに失敗したとき、画面に出すメッセージ(最初の1つ)を取り出す
export function firstError(error: z.ZodError): string {
  return error.issues[0]?.message ?? INVALID;
}

// ボタン操作用。おかしな値なら「不正な操作です」で止める
// (権限エラーと同じく例外にする。画面の操作では起きず、値を書き換えられたときだけ起きるため)
export function parseOrThrow<T extends z.ZodType>(schema: T, input: unknown): z.output<T> {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new Error("不正な操作です");
  }
  return result.data;
}

// URL の値用。おかしな値なら null を返す(ページ側で notFound() にする)
export function parseParam<T extends z.ZodType>(schema: T, input: unknown): z.output<T> | null {
  const result = schema.safeParse(input);
  return result.success ? result.data : null;
}
