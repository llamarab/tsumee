import { expect, test, type Page } from "@playwright/test";
import { signupAndLogin } from "./helpers";

/** グループ作成の画面からグループを作る(投稿先を選べるようにするため) */
async function createGroup(page: Page, name: string) {
  await page.goto("/groups/new");
  await page.getByLabel("グループ名").fill(name);
  await page.getByRole("button", { name: "作成する" }).click();
  await expect(page).toHaveURL(/\/groups\/\d+/);
}

test.describe("/home の投稿フォーム", () => {
  test("空のまま投稿するとエラーを出し、入力するとその欄のエラーが消える", async ({ page }) => {
    await signupAndLogin(page);

    await page.getByRole("button", { name: "投稿する" }).click();
    await expect(page.getByText("タイトルを入力してください")).toBeVisible();
    await expect(page.getByText("本文を入力してください")).toBeVisible();

    await page.getByLabel("タイトル").fill("日記");
    await expect(page.getByText("タイトルを入力してください")).toBeHidden();
    await expect(page.getByText("本文を入力してください")).toBeVisible();
  });

  test("書きかけの内容は、再読み込みしても下書きとして戻る", async ({ page }) => {
    await signupAndLogin(page);

    await page.getByLabel("タイトル").fill("下書きのタイトル");
    await page.getByLabel("本文").fill("下書きの本文");
    // 保存は入力が止まってから(0.5秒)なので、保存されるまで待つ
    await expect
      .poll(() => page.evaluate(() => Object.keys(localStorage).join(",")))
      .toContain("noname:post-draft:");

    await page.reload();

    // 戻したことはトーストでは知らせない(入力欄に戻るだけ)
    await expect(page.getByText("下書きを復元しました")).toHaveCount(0);
    await expect(page.getByLabel("タイトル")).toHaveValue("下書きのタイトル");
    await expect(page.getByLabel("本文")).toHaveValue("下書きの本文");
  });

  test("投稿先を選ばずに投稿すると確認が出て、「戻る」なら書いた内容が残る", async ({ page }) => {
    await signupAndLogin(page);
    await createGroup(page, "E2E のグループ");
    await page.goto("/home");

    await page.getByLabel("タイトル").fill("非公開の記事");
    await page.getByLabel("本文").fill("本文です");
    await page.getByRole("button", { name: "投稿する" }).click();

    const dialog = page.getByRole("alertdialog", { name: "非公開で投稿しますか?" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "戻る" }).click();

    await expect(dialog).toBeHidden();
    await expect(page.getByLabel("タイトル")).toHaveValue("非公開の記事");
    await expect(page.getByLabel("本文")).toHaveValue("本文です");
  });

  test("確認で「投稿する」を押すと非公開で投稿でき、記事のページに移る", async ({ page }) => {
    await signupAndLogin(page);
    await createGroup(page, "E2E のグループ");
    await page.goto("/home");

    await page.getByLabel("タイトル").fill("非公開の記事");
    await page.getByLabel("本文").fill("本文です");
    await page.getByRole("button", { name: "投稿する" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "投稿する" }).click();

    await expect(page).toHaveURL(/\/posts\/[0-9a-f-]{36}/);
    await expect(page.getByText("投稿しました")).toBeVisible();
    await expect(page.getByRole("heading", { name: "非公開の記事" })).toBeVisible();
  });

  test("グループに参加していなければ、「公開範囲を変更」でページを移らずにトーストで知らせる", async ({
    page,
  }) => {
    await signupAndLogin(page);
    await page.getByLabel("タイトル").fill("グループなしの記事");
    await page.getByLabel("本文").fill("本文です");
    await page.getByRole("button", { name: "投稿する" }).click();
    await expect(page).toHaveURL(/\/posts\/[0-9a-f-]{36}$/);
    const postUrl = page.url();

    await page.getByRole("button", { name: "記事の操作" }).click();
    await page.getByRole("menuitem", { name: "公開範囲を変更" }).click();
    await expect(
      page.getByText("グループに参加していないため、公開範囲を変更できません"),
    ).toBeVisible();
    expect(page.url()).toBe(postUrl);
  });
});
