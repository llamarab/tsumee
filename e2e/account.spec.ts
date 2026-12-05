import { expect, test, type Page } from "@playwright/test";
import { latestSignupCode, newUser, PASSWORD, signupAndLogin } from "./helpers";

/** アカウントのポップアップを開く */
async function openAccountDialog(page: Page) {
  await page.getByRole("button", { name: "アカウントと設定" }).click();
}

/** ポップアップから、メールアドレス・パスワードの変更のページへ */
async function openChangePage(page: Page, name: "メールアドレスを変更" | "パスワードを変更") {
  await openAccountDialog(page);
  await page.getByRole("link", { name }).click();
  await expect(page).toHaveURL(/\/account\/(email|password)$/);
}

/** ポップアップからログアウトする */
async function logout(page: Page) {
  await openAccountDialog(page);
  await page.getByRole("button", { name: "ログアウト" }).click();
  await expect(page).toHaveURL(/\/login/);
}

/** ログイン画面から、メールアドレスとパスワードを指定してログインを試す */
async function tryLogin(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByLabel("メールアドレス").fill(email);
  await page.getByLabel("パスワード").fill(password);
  await page.getByRole("button", { name: "ログイン" }).click();
}

test.describe("登録内容の変更", () => {
  test("ユーザー名は、ポップアップの中で入力欄に変えて確定できる", async ({ page }) => {
    await signupAndLogin(page);
    await openAccountDialog(page);
    const dialog = page.getByRole("dialog");

    await dialog.getByRole("button", { name: "ユーザー名を変更" }).click();
    // 空のまま確定するとエラー
    await dialog.getByLabel("新しいユーザー名").fill("");
    await dialog.getByRole("button", { name: "ユーザー名を確定" }).click();
    await expect(dialog.getByText("ユーザー名を入力してください")).toBeVisible();

    await dialog.getByLabel("新しいユーザー名").fill("新しい名前");
    await dialog.getByRole("button", { name: "ユーザー名を確定" }).click();
    await expect(page.getByText("ユーザー名を変更しました")).toBeVisible();
    // 入力欄は元の表示に戻り、新しい名前が出る
    await expect(dialog.getByLabel("新しいユーザー名")).toBeHidden();
    await expect(dialog.getByText("新しい名前")).toBeVisible();
  });

  test("パスワードは、今のパスワードが合っていれば変えられ、新しいパスワードでログインできる", async ({
    page,
  }) => {
    const user = await signupAndLogin(page);
    await openChangePage(page, "パスワードを変更");
    const newPassword = "newpassword5678";

    await page.locator("#currentPassword").fill("wrongpassword");
    await page.getByLabel("新しいパスワード", { exact: true }).fill(newPassword);
    await page.getByLabel("新しいパスワード(確認用)").fill(newPassword);
    await page.getByRole("button", { name: "パスワードを変更" }).click();
    await expect(page.getByText("今のパスワードが間違っています")).toBeVisible();

    await page.locator("#currentPassword").fill(PASSWORD);
    await page.getByLabel("新しいパスワード", { exact: true }).fill(newPassword);
    await page.getByLabel("新しいパスワード(確認用)").fill(newPassword);
    await page.getByRole("button", { name: "パスワードを変更" }).click();
    await expect(page.getByText("パスワードを変更しました")).toBeVisible();

    await logout(page);
    await tryLogin(page, user.email, PASSWORD);
    await expect(page.getByText("メールアドレスまたはパスワードが間違っています")).toBeVisible();
    await tryLogin(page, user.email, newPassword);
    await expect(page).toHaveURL(/\/home$/);
  });

  test("メールアドレスは、新しいアドレスに届いた認証コードを入れると変わる", async ({ page }) => {
    await signupAndLogin(page);
    await openChangePage(page, "メールアドレスを変更");
    const { email: newEmail } = newUser();

    await page.getByLabel("新しいメールアドレス").fill(newEmail);
    await page.locator("#emailPassword").fill(PASSWORD);
    await page.getByRole("button", { name: "認証コードを送る" }).click();
    await expect(page.getByText("認証コードを送りました", { exact: true })).toBeVisible();
    await expect(page.getByText(newEmail)).toBeVisible();

    // 空・違うコードではエラー
    await page.getByRole("button", { name: "メールアドレスを変更" }).click();
    await expect(page.getByText("認証コードを入力してください")).toBeVisible();
    const code = await latestSignupCode(newEmail);
    await page.getByLabel("認証コード").fill(code === "000000" ? "111111" : "000000");
    await page.getByRole("button", { name: "メールアドレスを変更" }).click();
    await expect(page.getByText("認証コードが違います")).toBeVisible();

    await page.getByLabel("認証コード").fill(code);
    await page.getByRole("button", { name: "メールアドレスを変更" }).click();
    await expect(page.getByText("メールアドレスを変更しました")).toBeVisible();
    await expect(page.getByText(`今のメールアドレス:${newEmail}`)).toBeVisible();

    // 新しいアドレスでログインできる
    await logout(page);
    await tryLogin(page, newEmail, PASSWORD);
    await expect(page).toHaveURL(/\/home$/);
  });
});

test.describe("アカウントの削除", () => {
  test("パスワードを入れて削除でき、もうログインできない", async ({ page }) => {
    const user = await signupAndLogin(page);
    await openAccountDialog(page);
    await page.getByRole("button", { name: "アカウントを削除" }).click();

    const dialog = page.getByRole("alertdialog");
    await dialog.getByLabel("確認のため、パスワードを入力してください").fill("wrongpassword");
    await dialog.getByRole("button", { name: "削除する" }).click();
    await expect(dialog.getByText("パスワードが間違っています")).toBeVisible();

    await dialog.getByLabel("確認のため、パスワードを入力してください").fill(PASSWORD);
    await dialog.getByRole("button", { name: "削除する" }).click();
    await expect(page.getByText("アカウントを削除しました")).toBeVisible();

    await tryLogin(page, user.email, PASSWORD);
    await expect(page.getByText("メールアドレスまたはパスワードが間違っています")).toBeVisible();
  });

  test("ほかに管理者がいない作成者のグループがあると、削除できない", async ({ page }) => {
    await signupAndLogin(page);
    await page.goto("/groups/new");
    await page.getByLabel("グループ名").fill("引き継ぎ先のないグループ");
    await page.getByRole("button", { name: "作成する" }).click();
    await expect(page).toHaveURL(/\/groups\/\d+/);

    await openAccountDialog(page);
    await page.getByRole("button", { name: "アカウントを削除" }).click();
    const dialog = page.getByRole("alertdialog");
    await dialog.getByLabel("確認のため、パスワードを入力してください").fill(PASSWORD);
    await dialog.getByRole("button", { name: "削除する" }).click();
    await expect(
      dialog.getByText(/「引き継ぎ先のないグループ」には、あなたのほかに管理者がいません/),
    ).toBeVisible();
  });
});
