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

    // 上のバーの「ログイン」と、いちばん下の「Tsumee をはじめる」からも、ログインへ進める
    await expect(page.getByRole("link", { name: "ログイン" })).toHaveAttribute("href", "/login");
    await expect(page.getByRole("link", { name: "Tsumee をはじめる" })).toHaveAttribute(
      "href",
      "/login",
    );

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

  test("robots.txt は、LP・ログイン・利用規約・プライバシーポリシーだけを検索エンジンに許す", async ({
    request,
  }) => {
    const res = await request.get("/robots.txt");
    expect(res.ok()).toBe(true);
    const text = await res.text();
    expect(text).toContain("Allow: /$");
    expect(text).toContain("Allow: /privacy$");
    expect(text).toContain("Allow: /terms$");
    expect(text).toContain("Disallow: /");
  });

  test("ログインしていなくても、LP とログインの画面から利用規約・プライバシーポリシーを開ける", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "利用規約" }).click();
    await expect(page).toHaveURL(/\/terms$/);
    await expect(page).toHaveTitle("利用規約 | Tsumee");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("利用規約");

    await page.goto("/login");
    await page.getByRole("link", { name: "プライバシーポリシー" }).click();
    await expect(page).toHaveURL(/\/privacy$/);
    await expect(page).toHaveTitle("プライバシーポリシー | Tsumee");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("プライバシーポリシー");
    await expect(page.getByRole("link", { name: "support@tsumee.com" })).toHaveAttribute(
      "href",
      "mailto:support@tsumee.com",
    );
  });

  test("タブとホーム画面のアイコンは、ログインしていなくても読める", async ({ page, request }) => {
    await page.goto("/");
    const hrefs = await page
      .locator('link[rel="icon"], link[rel="apple-touch-icon"]')
      .evaluateAll((links) => links.map((link) => link.getAttribute("href")!));
    // favicon.ico・icon.png・apple-icon.png の3つ
    expect(hrefs).toHaveLength(3);
    for (const href of hrefs) {
      const res = await request.get(href, { maxRedirects: 0 });
      expect(res.status(), href).toBe(200);
      expect(res.headers()["content-type"], href).toMatch(/^image\//);
    }
  });
});
