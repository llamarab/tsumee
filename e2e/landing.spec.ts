import { expect, test } from "@playwright/test";
import { signupAndLogin } from "./helpers";

test.describe("トップページ", () => {
  test("ログインしていなければ、サイトの案内が出て、「利用する」からログインへ進める", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(page).toHaveURL(/\/$/);
    await expect(page).toHaveTitle(/Tsumee/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Tsumee");
    await expect(page.getByText("気軽に記録しよう。")).toBeVisible();
    // ログインしていなければ、サイドバーは出さない
    await expect(page.getByRole("complementary")).toHaveCount(0);

    await page.getByRole("link", { name: "利用する" }).click();
    await expect(page).toHaveURL(/\/login$/);
    await expect(page).toHaveTitle("ログイン | Tsumee");
    await expect(page.getByRole("complementary")).toHaveCount(0);
  });

  test("ログイン中なら、/home へ移る", async ({ page }) => {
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
