import { expect, test, type Page } from "@playwright/test";
import {
  clearMail,
  enterCode,
  latestCode,
  login,
  newUser,
  requestCode,
  signupAndLogin,
} from "./helpers";

/** アカウントのポップアップを開く */
async function openAccountDialog(page: Page) {
  await page.getByRole("button", { name: "アカウントと設定" }).click();
}

/** ポップアップから、メールアドレスの変更のページへ */
async function openEmailPage(page: Page) {
  await openAccountDialog(page);
  await page.getByRole("link", { name: "メールアドレスを変更" }).click();
  await expect(page).toHaveURL(/\/account\/email$/);
}

/** ポップアップからログアウトする */
async function logout(page: Page) {
  await openAccountDialog(page);
  await page.getByRole("button", { name: "ログアウト" }).click();
  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByText("ログアウトしました")).toBeVisible();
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

  test("メールアドレスは、新しいアドレスに届いた認証コードを入れると変わる", async ({ page }) => {
    await signupAndLogin(page);
    await openEmailPage(page);
    const { email: newEmail } = newUser();

    await page.getByLabel("新しいメールアドレス").fill(newEmail);
    await page.getByRole("button", { name: "認証コードを送る" }).click();
    await expect(page.getByText("認証コードを送りました", { exact: true })).toBeVisible();
    await expect(page.getByText(newEmail)).toBeVisible();

    // 空・違うコードではエラー
    await page.getByRole("button", { name: "メールアドレスを変更" }).click();
    await expect(page.getByText("認証コードを入力してください")).toBeVisible();
    const code = await latestCode(newEmail);
    await page.getByLabel("認証コード").fill(code === "000000" ? "111111" : "000000");
    await page.getByRole("button", { name: "メールアドレスを変更" }).click();
    await expect(page.getByText("認証コードが違います")).toBeVisible();

    await page.getByLabel("認証コード").fill(code);
    await page.getByRole("button", { name: "メールアドレスを変更" }).click();
    await expect(page.getByText("メールアドレスを変更しました")).toBeVisible();
    await expect(page.getByText(`今のメールアドレス:${newEmail}`)).toBeVisible();

    // 新しいアドレスでログインできる(登録済みなので、ユーザー名は聞かれない)
    await logout(page);
    await clearMail(newEmail);
    await login(page, newEmail);
  });
});

test.describe("アカウントの削除", () => {
  test("ユーザー名を入れて削除でき、同じメールアドレスでは初めての人として扱われる", async ({
    page,
  }) => {
    const user = await signupAndLogin(page);
    await openAccountDialog(page);
    await page.getByRole("button", { name: "アカウントを削除" }).click();

    const dialog = page.getByRole("alertdialog");
    const confirmField = dialog.getByLabel(/確認のため、ユーザー名「.+」を入力してください/);
    await confirmField.fill("ちがう名前");
    await dialog.getByRole("button", { name: "削除する" }).click();
    await expect(dialog.getByText("ユーザー名が違います")).toBeVisible();

    await confirmField.fill(user.username);
    await dialog.getByRole("button", { name: "削除する" }).click();
    await expect(page.getByText("アカウントを削除しました")).toBeVisible();

    // 同じメールアドレスでログインすると、ユーザー名を決める画面になる(アカウントはもう無い)
    await requestCode(page, user.email);
    await enterCode(page, user.email);
    await expect(page).toHaveURL(/\/login\/username\?token=/);
  });

  test("ほかに管理者がいない作成者のグループがあると、削除できない", async ({ page }) => {
    const user = await signupAndLogin(page);
    await page.goto("/groups/new");
    await page.getByLabel("グループ名").fill("引き継ぎ先のないグループ");
    await page.getByRole("button", { name: "作成する" }).click();
    await expect(page).toHaveURL(/\/groups\/\d+/);

    await openAccountDialog(page);
    await page.getByRole("button", { name: "アカウントを削除" }).click();
    const dialog = page.getByRole("alertdialog");
    await dialog.getByLabel(/確認のため、ユーザー名「.+」を入力してください/).fill(user.username);
    await dialog.getByRole("button", { name: "削除する" }).click();
    await expect(
      dialog.getByText(/「引き継ぎ先のないグループ」には、あなたのほかに管理者がいません/),
    ).toBeVisible();
  });
});
