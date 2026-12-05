import { expect, test } from "@playwright/test";
import { signupAndLogin } from "./helpers";

test.describe("見つからないときのページ(404)", () => {
  test("ログインしていなければ、存在しない URL でもログイン画面に移る(ルートガード)", async ({
    page,
  }) => {
    await page.goto("/no-such-page");
    await expect(page).toHaveURL(/\/login\?next=%2Fno-such-page$/);
  });

  test("ログイン中に存在しない URL を開くと、404 で「ページが見つかりません」が出る", async ({
    page,
  }) => {
    await signupAndLogin(page);
    const res = await page.goto("/no-such-page");

    expect(res?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("ページが見つかりません");
    await expect(page).toHaveTitle("ページが見つかりません | 招待制グループブログ");
  });

  test("見る権限のない(存在しない)記事を開いても、同じ画面が出る", async ({ page }) => {
    await signupAndLogin(page);
    await page.goto("/posts/00000000-0000-4000-8000-000000000000");

    await expect(page.getByRole("heading", { level: 1 })).toHaveText("ページが見つかりません");

    // ログイン中なら、トップから /home へ移る
    await page.getByRole("link", { name: "トップへ戻る" }).click();
    await expect(page).toHaveURL(/\/home$/);
  });
});
