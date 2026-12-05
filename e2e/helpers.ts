// テストで何度も使う操作をまとめる
import { expect, type Page } from "@playwright/test";

export const PASSWORD = "password1234";

/** テストごとに別のユーザーにする(同時に動かしても、前回のデータが残っていてもぶつからない) */
export function newUser() {
  const id = `${Date.now()}${Math.floor(Math.random() * 1_000_000)}`;
  return { username: `e2e${id}`.slice(0, 20), email: `e2e-${id}@example.com` };
}

// 開発用のメールサーバー(Mailpit)。API が送ったメールを、ここの API で読む
const MAILPIT_URL = "http://127.0.0.1:8025";

/** そのメールアドレスに届いた、一番新しい登録の認証コード(届くまで少し待つ) */
export async function latestSignupCode(email: string): Promise<string> {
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

/** 新規登録の画面に入力して送る(認証コードの入力画面に移る) */
export async function fillSignupForm(page: Page, user: { username: string; email: string }) {
  await page.goto("/signup");
  await page.getByLabel("ユーザー名").fill(user.username);
  await page.getByLabel("メールアドレス").fill(user.email);
  await page.getByLabel("パスワード", { exact: true }).fill(PASSWORD);
  await page.getByLabel("パスワード(確認用)").fill(PASSWORD);
  await page.getByRole("button", { name: "認証コードを送る" }).click();
  await expect(page).toHaveURL(/\/signup\/verify/);
}

/** 新規登録の画面から登録する。メールで届いた認証コードも入れる(登録が終わるとログイン画面に移る) */
export async function signup(page: Page, user: { username: string; email: string }) {
  await fillSignupForm(page, user);
  await page.getByLabel("認証コード").fill(await latestSignupCode(user.email));
  await page.getByRole("button", { name: "登録する" }).click();
  await expect(page).toHaveURL(/\/login/);
}

/** ログイン画面からログインする(ログインが終わると /home に移る) */
export async function login(page: Page, email: string) {
  await page.goto("/login");
  await page.getByLabel("メールアドレス").fill(email);
  await page.getByLabel("パスワード").fill(PASSWORD);
  await page.getByRole("button", { name: "ログイン" }).click();
  await expect(page).toHaveURL(/\/home/);
}

/** 新しいユーザーを作って、ログインした状態にする */
export async function signupAndLogin(page: Page) {
  const user = newUser();
  await signup(page, user);
  await login(page, user.email);
  return user;
}
