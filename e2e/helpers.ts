// テストで何度も使う操作をまとめる
import { expect, type Page } from "@playwright/test";

/** テストごとに別のユーザーにする(同時に動かしても、前回のデータが残っていてもぶつからない) */
export function newUser() {
  const id = `${Date.now()}${Math.floor(Math.random() * 1_000_000)}`;
  return { username: `e2e${id}`.slice(0, 20), email: `e2e-${id}@example.com` };
}

// 開発用のメールサーバー(Mailpit)。API が送ったメールを、ここの API で読む
const MAILPIT_URL = "http://127.0.0.1:8025";

/**
 * そのメールアドレスに届いたメールを消す。
 * 同じアドレスに何度もコードを送るテストで、前のコードを読んでしまわないように、送る前に呼ぶ
 */
export async function clearMail(email: string): Promise<void> {
  const query = encodeURIComponent(`to:"${email}"`);
  await fetch(`${MAILPIT_URL}/api/v1/search?query=${query}`, { method: "DELETE" });
}

/** そのメールアドレスに届いた、一番新しい認証コード(届くまで少し待つ) */
export async function latestCode(email: string): Promise<string> {
  let code: string | undefined;
  await expect
    .poll(async () => {
      const query = encodeURIComponent(`to:"${email}"`);
      const res = await fetch(`${MAILPIT_URL}/api/v1/search?query=${query}&limit=1`);
      const { messages } = (await res.json()) as { messages: { ID: string }[] };
      if (messages.length === 0) return undefined;
      const message = await fetch(`${MAILPIT_URL}/api/v1/message/${messages[0]!.ID}`);
      const { Text } = (await message.json()) as { Text: string };
      code = /認証コード: (\d{6})/.exec(Text)?.[1];
      return code;
    })
    .toBeDefined();
  return code!;
}

/** ログイン画面で「メールアドレスでログイン」を選び、認証コードを送る(コード入力の画面に移る) */
export async function requestCode(page: Page, email: string, loginPath = "/login") {
  await clearMail(email);
  await page.goto(loginPath);
  await page.getByRole("button", { name: "メールアドレスでログイン" }).click();
  await page.getByLabel("メールアドレス").fill(email);
  await page.getByRole("button", { name: "認証コードを送る" }).click();
  await expect(page).toHaveURL(/\/login\/verify\?token=/);
}

/** 届いた認証コードを入れる */
export async function enterCode(page: Page, email: string) {
  await page.getByLabel("認証コード").fill(await latestCode(email));
  await page.getByRole("button", { name: "ログイン" }).click();
}

/** 登録済みのユーザーが、メールの認証コードでログインする(/home に移る) */
export async function login(page: Page, email: string) {
  await requestCode(page, email);
  await enterCode(page, email);
  await expect(page).toHaveURL(/\/home$/);
}

/** 初めてのユーザーが、認証コードを入れてユーザー名を決める(ログインして /home に移る) */
export async function signup(page: Page, user: { username: string; email: string }) {
  await requestCode(page, user.email);
  await enterCode(page, user.email);
  await expect(page).toHaveURL(/\/login\/username\?token=/);
  await page.getByLabel("ユーザー名").fill(user.username);
  await page.getByRole("button", { name: "はじめる" }).click();
  await expect(page).toHaveURL(/\/home$/);
}

/** 新しいユーザーを作って、ログインした状態にする */
export async function signupAndLogin(page: Page) {
  const user = newUser();
  await signup(page, user);
  return user;
}
