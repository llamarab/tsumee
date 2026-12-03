import { expect, test } from "@playwright/test";
import { signupAndLogin } from "./helpers";

test.describe("トップページ(LP)", () => {
  test("ログインしていなければ LP が出て、新規登録・ログインへ進める", async ({ page }) => {
    await page.goto("/");

    await expect(page).toHaveURL(/\/$/);
    await expect(page).toHaveTitle(/招待制グループブログ/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("知っている人とだけ");

    await page.getByRole("link", { name: "新規登録" }).first().click();
    await expect(page).toHaveURL(/\/signup$/);
    await expect(page).toHaveTitle("新規登録 | 招待制グループブログ");
  });

  test("ログイン中なら、LP ではなく /home へ移る", async ({ page }) => {
    await signupAndLogin(page);
    await page.goto("/");
    await expect(page).toHaveURL(/\/home$/);
  });

  test("robots.txt は、LP・ログイン・新規登録だけを検索エンジンに許す", async ({ request }) => {
    const res = await request.get("/robots.txt");
    expect(res.ok()).toBe(true);
    const text = await res.text();
    expect(text).toContain("Allow: /$");
    expect(text).toContain("Disallow: /");
  });
});
