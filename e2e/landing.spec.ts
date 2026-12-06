import { expect, test } from "@playwright/test";
import { signupAndLogin } from "./helpers";

test.describe("トップページ(LP)", () => {
  test("ログインしていなければ LP が出て、ログインへ進める", async ({ page }) => {
    await page.goto("/");

    await expect(page).toHaveURL(/\/$/);
    await expect(page).toHaveTitle(/招待制グループブログ/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("招待制グループブログ");
    await expect(
      page.getByText("招待した人だけがグループに入れる、クローズドなブログです。"),
    ).toBeVisible();

    await page.getByRole("link", { name: "ログインして、書きはじめる" }).click();
    await expect(page).toHaveURL(/\/login$/);
    await expect(page).toHaveTitle("ログイン | 招待制グループブログ");
  });

  test("ログイン中なら、LP ではなく /home へ移る", async ({ page }) => {
    await signupAndLogin(page);
    await page.goto("/");
    await expect(page).toHaveURL(/\/home$/);
  });

  test("robots.txt は、LP・ログインだけを検索エンジンに許す", async ({ request }) => {
    const res = await request.get("/robots.txt");
    expect(res.ok()).toBe(true);
    const text = await res.text();
    expect(text).toContain("Allow: /$");
    expect(text).toContain("Disallow: /");
  });
});
