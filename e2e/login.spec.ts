import { expect, test } from "@playwright/test";
import { login, newUser, signup } from "./helpers";

test.describe("ログイン", () => {
  test("空のままログインすると、ブラウザでエラーを出す", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: "ログイン" }).click();

    await expect(page.getByText("メールアドレスとパスワードを入力してください")).toHaveCount(2);
    await expect(page).toHaveURL(/\/login/);
  });

  test("パスワードが違うと、サーバーからのエラーを出す", async ({ page }) => {
    const user = newUser();
    await signup(page, user);

    await page.getByLabel("メールアドレス").fill(user.email);
    await page.getByLabel("パスワード").fill("wrong-password");
    await page.getByRole("button", { name: "ログイン" }).click();

    await expect(page.getByText("メールアドレスまたはパスワードが間違っています")).toBeVisible();
  });

  test("登録したユーザーでログインすると /home に移る", async ({ page }) => {
    const user = newUser();
    await signup(page, user);
    await login(page, user.email);
  });

  test("ログインしていないと、/home を開いてもログイン画面に戻される", async ({ page }) => {
    await page.goto("/home");
    await expect(page).toHaveURL(/\/login/);
  });
});
