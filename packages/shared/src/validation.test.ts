import { describe, expect, it } from "vitest";
import { LIMITS } from "./limits";
import {
  changeEmailSchema,
  changePasswordFormSchema,
  createGroupSchema,
  deleteAccountSchema,
  createPostSchema,
  deleteGroupSchema,
  firstError,
  groupIdArgSchema,
  groupIdParam,
  groupIdSchema,
  inviteCodeParam,
  joinGroupSchema,
  resendSignupCodeSchema,
  signupCodeFormSchema,
  updateUsernameSchema,
  verifySignupSchema,
  loginSchema,
  memberActionSchema,
  parseOrThrow,
  parseParam,
  postFieldsSchema,
  postPageSchema,
  postSearchQuerySchema,
  postListViewSchema,
  postUuidParam,
  postUuidSchema,
  removePostFromGroupsSchema,
  updateSettingsSchema,
  setAdminRoleSchema,
  signupFormSchema,
  signupSchema,
  updateGroupSchema,
  updatePostSchema,
  updateVisibilitySchema,
} from "./validation";
import type * as z from "zod";

const UUID = "0d649bc1-4786-46f2-aaf3-4dada82b443d";

// チェックに失敗したときの、画面に出すメッセージを取り出す
function errorOf(schema: z.ZodType, input: unknown): string | undefined {
  const result = schema.safeParse(input);
  return result.success ? undefined : firstError(result.error);
}

// ---- 手で入力するフォーム(第1段階) ----

describe("signupSchema(アカウント登録)", () => {
  const valid = { username: "taro", email: "taro@example.com", password: "password123" };

  it("正しい入力は通り、ユーザー名とメールの前後の空白を除く", () => {
    const result = signupSchema.parse({
      ...valid,
      username: "  taro  ",
      email: " taro@example.com ",
    });
    expect(result).toEqual(valid);
  });

  it("パスワードは trim しない(空白もパスワードの一部)", () => {
    expect(signupSchema.parse({ ...valid, password: " pass word " }).password).toBe(" pass word ");
  });

  it("ユーザー名が空(空白だけ)ならエラー", () => {
    expect(errorOf(signupSchema, { ...valid, username: "   " })).toBe(
      "ユーザー名を入力してください",
    );
  });

  it(`ユーザー名は${LIMITS.username}文字まで`, () => {
    expect(
      errorOf(signupSchema, { ...valid, username: "a".repeat(LIMITS.username) }),
    ).toBeUndefined();
    expect(errorOf(signupSchema, { ...valid, username: "a".repeat(LIMITS.username + 1) })).toBe(
      `ユーザー名は${LIMITS.username}文字以内で入力してください`,
    );
  });

  it("絵文字は1文字と数える", () => {
    expect(
      errorOf(signupSchema, { ...valid, username: "😀".repeat(LIMITS.username) }),
    ).toBeUndefined();
  });

  it("メールアドレスの形式が違えばエラー", () => {
    expect(errorOf(signupSchema, { ...valid, email: "taro" })).toBe(
      "メールアドレスの形式が正しくありません",
    );
  });

  it(`パスワードは${LIMITS.passwordMin}〜${LIMITS.passwordMax}文字`, () => {
    expect(errorOf(signupSchema, { ...valid, password: "a".repeat(LIMITS.passwordMin - 1) })).toBe(
      `パスワードは${LIMITS.passwordMin}文字以上にしてください`,
    );
    expect(errorOf(signupSchema, { ...valid, password: "a".repeat(LIMITS.passwordMax + 1) })).toBe(
      `パスワードは${LIMITS.passwordMax}文字以内にしてください`,
    );
  });

  it("項目が送られてこない(null)ならエラー", () => {
    expect(errorOf(signupSchema, { ...valid, username: null })).toBe("入力内容が正しくありません");
  });
});

describe("signupFormSchema(アカウント登録の画面。確認用のパスワード付き)", () => {
  const valid = {
    username: "taro",
    email: "taro@example.com",
    password: "password123",
    passwordConfirm: "password123",
  };

  it("パスワードと確認用が同じなら通る", () => {
    expect(errorOf(signupFormSchema, valid)).toBeUndefined();
  });

  it("確認用が違うと、確認用の欄にエラーが付く", () => {
    const result = signupFormSchema.safeParse({ ...valid, passwordConfirm: "password124" });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]).toMatchObject({
      message: "パスワードが一致しません",
      path: ["passwordConfirm"],
    });
  });

  it("確認用が空ならエラー", () => {
    expect(errorOf(signupFormSchema, { ...valid, passwordConfirm: "" })).toBe(
      "確認用のパスワードを入力してください",
    );
  });

  it("signupSchema のルール(メールの形式など)もそのまま使う", () => {
    expect(errorOf(signupFormSchema, { ...valid, email: "abc" })).toBe(
      "メールアドレスの形式が正しくありません",
    );
  });
});

describe("認証コード(登録のメールアドレスの確認)", () => {
  const token = "a".repeat(64);

  it("6桁の数字なら通る。前後の空白と全角の数字は直す", () => {
    expect(verifySignupSchema.parse({ token, code: "012345" }).code).toBe("012345");
    expect(verifySignupSchema.parse({ token, code: " 123456 " }).code).toBe("123456");
    expect(verifySignupSchema.parse({ token, code: "１２３４５６" }).code).toBe("123456");
  });

  it("空なら「入力してください」、形が違えば「6桁の数字で」", () => {
    expect(errorOf(signupCodeFormSchema, { code: " " })).toBe("認証コードを入力してください");
    expect(errorOf(signupCodeFormSchema, { code: "12345" })).toBe(
      "認証コードは6桁の数字で入力してください",
    );
    expect(errorOf(signupCodeFormSchema, { code: "12345a" })).toBe(
      "認証コードは6桁の数字で入力してください",
    );
  });

  it("仮登録の目印は、64文字の16進数だけ", () => {
    expect(errorOf(resendSignupCodeSchema, { token })).toBeUndefined();
    expect(errorOf(resendSignupCodeSchema, { token: "x".repeat(64) })).toBe(
      "入力内容が正しくありません",
    );
    expect(errorOf(verifySignupSchema, { token: "abc", code: "123456" })).toBe(
      "入力内容が正しくありません",
    );
  });
});

describe("登録内容の変更・アカウントの削除", () => {
  it("ユーザー名は登録と同じルール", () => {
    expect(updateUsernameSchema.parse({ username: " 太郎 " }).username).toBe("太郎");
    expect(errorOf(updateUsernameSchema, { username: " " })).toBe("ユーザー名を入力してください");
  });

  it("パスワードの変更は、今のパスワードが必要で、新しいほうは登録と同じルール。確認用と一致を見る", () => {
    const ok = {
      currentPassword: "old",
      newPassword: "newpassword",
      newPasswordConfirm: "newpassword",
    };
    expect(errorOf(changePasswordFormSchema, ok)).toBeUndefined();
    expect(errorOf(changePasswordFormSchema, { ...ok, currentPassword: "" })).toBe(
      "今のパスワードを入力してください",
    );
    expect(
      errorOf(changePasswordFormSchema, {
        ...ok,
        newPassword: "short",
        newPasswordConfirm: "short",
      }),
    ).toBe(`パスワードは${LIMITS.passwordMin}文字以上にしてください`);
    expect(errorOf(changePasswordFormSchema, { ...ok, newPasswordConfirm: "other" })).toBe(
      "パスワードが一致しません",
    );
  });

  it("メールアドレスの変更は、形式と今のパスワードを見る", () => {
    expect(errorOf(changeEmailSchema, { email: "a@example.com", password: "x" })).toBeUndefined();
    expect(errorOf(changeEmailSchema, { email: "", password: "x" })).toBe(
      "メールアドレスを入力してください",
    );
    expect(errorOf(changeEmailSchema, { email: "a", password: "x" })).toBe(
      "メールアドレスの形式が正しくありません",
    );
  });

  it("アカウントの削除は、パスワードが必要", () => {
    expect(errorOf(deleteAccountSchema, { password: "" })).toBe("今のパスワードを入力してください");
  });
});

describe("loginSchema(ログイン)", () => {
  it("形式や長さは見せず、空かどうかだけ確認する", () => {
    expect(errorOf(loginSchema, { email: "taro", password: "a" })).toBeUndefined();
    expect(errorOf(loginSchema, { email: " ", password: "a" })).toBe(
      "メールアドレスとパスワードを入力してください",
    );
    expect(errorOf(loginSchema, { email: "taro@example.com", password: "" })).toBe(
      "メールアドレスとパスワードを入力してください",
    );
  });
});

describe("グループの作成・変更", () => {
  it("説明が空なら null にする", () => {
    expect(createGroupSchema.parse({ name: " 家族 ", description: "  " })).toEqual({
      name: "家族",
      description: null,
    });
  });

  it(`グループ名は${LIMITS.groupName}文字まで、説明は${LIMITS.groupDescription}文字まで`, () => {
    expect(
      errorOf(createGroupSchema, { name: "a".repeat(LIMITS.groupName + 1), description: "" }),
    ).toBe(`グループ名は${LIMITS.groupName}文字以内で入力してください`);
    expect(
      errorOf(createGroupSchema, {
        name: "家族",
        description: "a".repeat(LIMITS.groupDescription + 1),
      }),
    ).toBe(`グループの説明は${LIMITS.groupDescription}文字以内で入力してください`);
  });

  it("変更では groupId を数値にする", () => {
    expect(updateGroupSchema.parse({ groupId: "3", name: "家族", description: "" }).groupId).toBe(
      3,
    );
  });
});

describe("投稿の作成・編集・公開範囲", () => {
  it("投稿先の ID を数値にして、重複を1つにまとめる", () => {
    expect(
      createPostSchema.parse({ title: "t", body: "b", groupIds: ["1", "2", "1"] }).groupIds,
    ).toEqual([1, 2]);
  });

  it("投稿先は0個でもよい(非公開の投稿)", () => {
    expect(createPostSchema.parse({ title: "t", body: "b", groupIds: [] }).groupIds).toEqual([]);
  });

  it("タイトル・本文が空ならエラー", () => {
    expect(errorOf(createPostSchema, { title: " ", body: "b", groupIds: [] })).toBe(
      "タイトルを入力してください",
    );
    expect(errorOf(createPostSchema, { title: "t", body: "", groupIds: [] })).toBe(
      "本文を入力してください",
    );
  });

  it(`本文は${LIMITS.postBody}文字まで`, () => {
    expect(
      errorOf(createPostSchema, {
        title: "t",
        body: "a".repeat(LIMITS.postBody + 1),
        groupIds: [],
      }),
    ).toBe(`本文は${LIMITS.postBody}文字以内で入力してください`);
  });

  it("uuid の形式が違えばエラー", () => {
    expect(errorOf(updatePostSchema, { uuid: "xxx", title: "t", body: "b" })).toBe(
      "入力内容が正しくありません",
    );
    expect(errorOf(updateVisibilitySchema, { uuid: UUID, groupIds: ["abc"] })).toBe(
      "入力内容が正しくありません",
    );
  });
});

describe("postFieldsSchema(投稿のタイトルと本文。ブラウザでのチェック)", () => {
  it("タイトルと本文があれば通り、前後の空白を除く", () => {
    expect(postFieldsSchema.parse({ title: " 日記 ", body: " 本文 " })).toEqual({
      title: "日記",
      body: "本文",
    });
  });

  it("タイトルが空(空白だけ)ならエラー", () => {
    expect(errorOf(postFieldsSchema, { title: "  ", body: "本文" })).toBe(
      "タイトルを入力してください",
    );
  });

  it("本文が空ならエラー", () => {
    expect(errorOf(postFieldsSchema, { title: "日記", body: "" })).toBe("本文を入力してください");
  });

  it("投稿先(groupIds)が無くても通る", () => {
    expect(errorOf(postFieldsSchema, { title: "日記", body: "本文" })).toBeUndefined();
  });
});

describe("postSearchQuerySchema(投稿の検索キーワード)", () => {
  it("前後の空白を除く", () => {
    expect(postSearchQuerySchema.parse("  日記 ")).toBe("日記");
  });

  it("空でも通る(検索しない)", () => {
    expect(postSearchQuerySchema.parse("   ")).toBe("");
  });

  it("101文字以上ならエラー", () => {
    expect(errorOf(postSearchQuerySchema, "あ".repeat(101))).toBe(
      "検索キーワードは100文字以内で入力してください",
    );
  });
});

describe("postPageSchema(投稿一覧のページ分け)", () => {
  const uuid = "3f2b8c1e-4d5a-4b6c-8d7e-9f0a1b2c3d4e";

  it("何も無ければ、最初から20件", () => {
    expect(postPageSchema.parse({})).toEqual({ limit: 20 });
  });

  it("cursor と limit を受け取る(limit は数字にする)", () => {
    expect(postPageSchema.parse({ cursor: uuid, limit: "5" })).toEqual({ cursor: uuid, limit: 5 });
  });

  it("limit が 0・51 以上・数字でなければエラー", () => {
    for (const limit of ["0", "51", "abc", "-1", "1.5"]) {
      expect(errorOf(postPageSchema, { limit })).toBe("入力内容が正しくありません");
    }
  });

  it("cursor が uuid でなければエラー", () => {
    expect(errorOf(postPageSchema, { cursor: "abc" })).toBe("入力内容が正しくありません");
  });
});

// ---- ボタンだけで送信する操作(第2段階) ----

describe("parseOrThrow(ボタン操作)", () => {
  it("正しい値は変換して返す", () => {
    expect(parseOrThrow(groupIdSchema, { groupId: "3" })).toEqual({ groupId: 3 });
  });

  it.each([["abc"], ["1.5"], ["0"], ["-1"], ["01"], ["1234567890123456"], [null]])(
    "groupId=%s は「不正な操作です」で止める",
    (groupId) => {
      expect(() => parseOrThrow(groupIdSchema, { groupId })).toThrow("不正な操作です");
    },
  );

  it("ユーザー ID は BigInt にする", () => {
    expect(parseOrThrow(memberActionSchema, { groupId: "3", userId: "12" })).toEqual({
      groupId: 3,
      userId: BigInt(12),
    });
    expect(() => parseOrThrow(memberActionSchema, { groupId: "3", userId: "abc" })).toThrow();
  });

  it("権限は admin か member だけ", () => {
    expect(
      parseOrThrow(setAdminRoleSchema, { groupId: "3", userId: "12", role: "member" }).role,
    ).toBe("member");
    expect(() =>
      parseOrThrow(setAdminRoleSchema, { groupId: "3", userId: "12", role: "owner" }),
    ).toThrow();
  });

  it("招待リンクの引数は正の整数だけ(文字列の数字も弾く)", () => {
    expect(parseOrThrow(groupIdArgSchema, 3)).toBe(3);
    expect(() => parseOrThrow(groupIdArgSchema, "3")).toThrow();
    expect(() => parseOrThrow(groupIdArgSchema, -1)).toThrow();
    expect(() => parseOrThrow(groupIdArgSchema, 1.5)).toThrow();
  });

  it("グループ削除の確認名は trim し、無ければ空文字にする。長さでは弾かない", () => {
    expect(
      parseOrThrow(deleteGroupSchema, { groupId: "3", confirmName: " 家族 " }).confirmName,
    ).toBe("家族");
    expect(
      parseOrThrow(deleteGroupSchema, { groupId: "3", confirmName: undefined }).confirmName,
    ).toBe("");
    expect(
      parseOrThrow(deleteGroupSchema, { groupId: "3", confirmName: "a".repeat(100) }).confirmName,
    ).toHaveLength(100);
  });

  it("投稿の uuid の形式をチェックする", () => {
    expect(parseOrThrow(postUuidSchema, { uuid: UUID })).toEqual({ uuid: UUID });
    expect(() => parseOrThrow(postUuidSchema, { uuid: "xxx" })).toThrow();
  });

  it("外すグループは重複をまとめる。0個は通して actions 側で案内する", () => {
    expect(
      parseOrThrow(removePostFromGroupsSchema, { uuid: UUID, groupIds: ["1", "1", "2"] }).groupIds,
    ).toEqual([1, 2]);
    expect(parseOrThrow(removePostFromGroupsSchema, { uuid: UUID, groupIds: [] }).groupIds).toEqual(
      [],
    );
    expect(() =>
      parseOrThrow(removePostFromGroupsSchema, { uuid: UUID, groupIds: ["abc"] }),
    ).toThrow();
  });

  it("招待コードは16文字の 0-9a-f だけ", () => {
    expect(parseOrThrow(joinGroupSchema, { code: "0123456789abcdef" }).code).toBe(
      "0123456789abcdef",
    );
    expect(() => parseOrThrow(joinGroupSchema, { code: "0123456789ABCDEF" })).toThrow();
    expect(() => parseOrThrow(joinGroupSchema, { code: "abc" })).toThrow();
  });

  it("表示設定は list か card だけ", () => {
    expect(postListViewSchema.safeParse("card").success).toBe(true);
    expect(postListViewSchema.safeParse("grid").success).toBe(false);
  });
});

describe("updateSettingsSchema(設定の変更)", () => {
  it("変える項目だけを送れる", () => {
    expect(updateSettingsSchema.parse({ postListView: "card" })).toEqual({ postListView: "card" });
    expect(updateSettingsSchema.parse({ confirmPrivatePost: false })).toEqual({
      confirmPrivatePost: false,
    });
  });

  it("何も送らない・決まった値以外はエラー", () => {
    expect(updateSettingsSchema.safeParse({}).success).toBe(false);
    expect(updateSettingsSchema.safeParse({ postListView: "grid" }).success).toBe(false);
    expect(updateSettingsSchema.safeParse({ confirmPrivatePost: "false" }).success).toBe(false);
  });
});

// ---- URL に含まれる値 ----

describe("parseParam(URL の値)", () => {
  it("正しい値は変換して返す", () => {
    expect(parseParam(groupIdParam, "12")).toBe(12);
    expect(parseParam(postUuidParam, UUID)).toBe(UUID);
    expect(parseParam(inviteCodeParam, "0123456789abcdef")).toBe("0123456789abcdef");
  });

  it("おかしな値は null(ページ側で notFound にする)", () => {
    expect(parseParam(groupIdParam, "abc")).toBeNull();
    expect(parseParam(groupIdParam, "1.5")).toBeNull();
    expect(parseParam(postUuidParam, "xxx")).toBeNull();
    expect(parseParam(inviteCodeParam, "ZZZ")).toBeNull();
  });
});
