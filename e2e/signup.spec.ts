import { expect, test } from "@playwright/test";
import { newUser, PASSWORD, signup } from "./helpers";

test.describe("新規登録", () => {
  test("ボタンを押すまではエラーを出さず、押したら全部の欄のエラーを出す", async ({ page }) => {
    await page.goto("/signup");

    // 欄を TAB で移るだけでは、何も出ない
    await page.getByLabel("ユーザー名").focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(page.getByText("ユーザー名を入力してください")).toBeHidden();

    await page.getByRole("button", { name: "登録する" }).click();

    await expect(page.getByText("ユーザー名を入力してください")).toBeVisible();
    await expect(page.getByText("メールアドレスを入力してください")).toBeVisible();
    await expect(page.getByText("パスワードは8文字以上にしてください")).toBeVisible();
    await expect(page.getByText("確認用のパスワードを入力してください")).toBeVisible();
    // サーバーには送っていないので、ページはそのまま
    await expect(page).toHaveURL(/\/signup/);
  });

  test("エラーが出た欄に入力すると、その欄のエラーだけ消える", async ({ page }) => {
    await page.goto("/signup");
    await page.getByRole("button", { name: "登録する" }).click();
    await expect(page.getByText("ユーザー名を入力してください")).toBeVisible();

    await page.getByLabel("ユーザー名").fill("t");

    await expect(page.getByText("ユーザー名を入力してください")).toBeHidden();
    await expect(page.getByText("メールアドレスを入力してください")).toBeVisible();
  });

  test("パスワードと確認用が違うと「一致しません」が出る", async ({ page }) => {
    await page.goto("/signup");
    const user = newUser();
    await page.getByLabel("ユーザー名").fill(user.username);
    await page.getByLabel("メールアドレス").fill(user.email);
    await page.getByLabel("パスワード", { exact: true }).fill(PASSWORD);
    await page.getByLabel("パスワード(確認用)").fill(`${PASSWORD}x`);
    await page.getByRole("button", { name: "登録する" }).click();

    await expect(page.getByText("パスワードが一致しません")).toBeVisible();
    // パスワードの欄を直すと、確認用の「一致しません」も消える
    await page.getByLabel("パスワード", { exact: true }).fill(`${PASSWORD}x`);
    await expect(page.getByText("パスワードが一致しません")).toBeHidden();
  });

  test("正しく入力すると登録でき、同じメールアドレスではもう登録できない", async ({ page }) => {
    const user = newUser();
    await signup(page, user);

    // 2回目は、サーバーでしか分からないエラー(重複)が出る
    await page.goto("/signup");
    await page.getByLabel("ユーザー名").fill(user.username);
    await page.getByLabel("メールアドレス").fill(user.email);
    await page.getByLabel("パスワード", { exact: true }).fill(PASSWORD);
    await page.getByLabel("パスワード(確認用)").fill(PASSWORD);
    await page.getByRole("button", { name: "登録する" }).click();
    await expect(page.getByText("このメールアドレスは既に登録されています")).toBeVisible();
  });
});
