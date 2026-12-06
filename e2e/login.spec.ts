import { expect, test } from "@playwright/test";
import { enterCode, latestCode, login, newUser, requestCode, signup } from "./helpers";

test.describe("ログイン(メールアドレスの認証コード)", () => {
  test("「メールアドレスでログイン」を押すと欄が出て、空・形式違いはブラウザでエラーを出す", async ({
    page,
  }) => {
    await page.goto("/login");
    await expect(page.getByLabel("メールアドレス")).toBeHidden();
    await page.getByRole("button", { name: "メールアドレスでログイン" }).click();

    await page.getByRole("button", { name: "認証コードを送る" }).click();
    await expect(page.getByText("メールアドレスを入力してください")).toBeVisible();

    await page.getByLabel("メールアドレス").fill("taro");
    await page.getByRole("button", { name: "認証コードを送る" }).click();
    await expect(page.getByText("メールアドレスの形式が正しくありません")).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
  });

  test("初めての人は、コードのあとにユーザー名を決めてログインする(空・違うコードはエラー)", async ({
    page,
  }) => {
    const user = newUser();
    await requestCode(page, user.email);
    await expect(page.getByText(user.email)).toBeVisible();

    // 空のまま押すと、ブラウザのチェックでエラーが出る
    await page.getByRole("button", { name: "ログイン" }).click();
    await expect(page.getByText("認証コードを入力してください")).toBeVisible();

    // 違うコードだと、サーバーのエラーが出る
    const code = await latestCode(user.email);
    await page.getByLabel("認証コード").fill(code === "000000" ? "111111" : "000000");
    await page.getByRole("button", { name: "ログイン" }).click();
    await expect(page.getByText("認証コードが違います")).toBeVisible();

    // 正しいコードなら、ユーザー名を決める画面へ
    await page.getByLabel("認証コード").fill(code);
    await page.getByRole("button", { name: "ログイン" }).click();
    await expect(page).toHaveURL(/\/login\/username\?token=/);

    // ユーザー名が空ならエラー。決めたらログインして /home へ
    await page.getByRole("button", { name: "はじめる" }).click();
    await expect(page.getByText("ユーザー名を入力してください")).toBeVisible();
    await page.getByLabel("ユーザー名").fill(user.username);
    await page.getByRole("button", { name: "はじめる" }).click();
    await expect(page).toHaveURL(/\/home$/);
  });

  test("登録済みの人は、コードを入れるとそのままログインする(ユーザー名は聞かない)", async ({
    page,
  }) => {
    const user = newUser();
    await signup(page, user);
    await page.context().clearCookies();

    await login(page, user.email);
  });

  test("続けて再送しようとすると、待つように言われる", async ({ page }) => {
    await requestCode(page, newUser().email);
    await page.getByRole("button", { name: "認証コードを再送" }).click();
    await expect(page.getByText(/コードの再送は、\d+秒たってからお試しください/)).toBeVisible();
  });

  test("目印がおかしいと、ログインへ戻るように案内する", async ({ page }) => {
    await page.goto(`/login/verify?token=${"0".repeat(64)}`);
    await expect(page.getByText("ログインの手続きが見つかりません")).toBeVisible();
    await page.getByRole("link", { name: "ログインへ" }).click();
    await expect(page).toHaveURL(/\/login$/);
  });

  test("ログインしていないと、/home を開いてもログイン画面に戻され、ログイン後に元のページへ戻る", async ({
    page,
  }) => {
    const user = newUser();
    await page.goto("/groups/new");
    await expect(page).toHaveURL(/\/login\?next=%2Fgroups%2Fnew$/);

    // 戻り先(next)は、コード入力・ユーザー名の画面にも引き継がれる
    await requestCode(page, user.email, page.url().replace(/^https?:\/\/[^/]+/, ""));
    await enterCode(page, user.email);
    await page.getByLabel("ユーザー名").fill(user.username);
    await page.getByRole("button", { name: "はじめる" }).click();
    await expect(page).toHaveURL(/\/groups\/new$/);
  });
});

test.describe("ログイン(Google)", () => {
  test("キーを設定していなければ、ログイン画面に戻して「まだ使えません」と出す", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByRole("link", { name: "Google でログイン" }).click();
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByText("Google でのログインは、まだ使えません")).toBeVisible();
  });

  test("入口を通らずに戻り先を開いても(state が無い)、ログインさせない", async ({ page }) => {
    await page.goto("/auth/google/callback?code=abc&state=xyz");
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByText("Google でログインできませんでした")).toBeVisible();
  });

  test("Google の画面でやめたときは、ログイン画面に戻して知らせる", async ({ page }) => {
    await page.goto("/auth/google/callback?error=access_denied");
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByText("Google でのログインをやめました")).toBeVisible();
  });
});
