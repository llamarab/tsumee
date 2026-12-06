import { expect, test } from "@playwright/test";
import { signupAndLogin } from "./helpers";

test.describe("投稿一覧の表示方法(リスト/カード)", () => {
  test("押したらすぐ切り替わり、再読み込みしても選んだ表示のまま", async ({ page }) => {
    await signupAndLogin(page);
    await page.getByLabel("タイトル").fill("切り替えの記事");
    await page.getByLabel("本文").fill("本文");
    await page.getByRole("button", { name: "投稿する" }).click();
    await expect(page).toHaveURL(/\/posts\/[0-9a-f-]{36}/);

    await page.goto("/posts");
    const list = page.getByRole("button", { name: "リスト", exact: true });
    const card = page.getByRole("button", { name: "カード", exact: true });
    await expect(list).toHaveAttribute("aria-pressed", "true");

    // 保存(サーバー)の返事を待たずに切り替わる。返事を遅らせても、すぐカードになる
    let release!: () => void;
    const held = new Promise<void>((resolve) => (release = resolve));
    await page.route("**/posts", async (route) => {
      if (route.request().method() === "POST") await held;
      await route.continue();
    });
    await card.click();
    await expect(card).toHaveAttribute("aria-pressed", "true", { timeout: 500 });
    await expect(page.locator("ul.grid")).toBeVisible({ timeout: 500 });
    // 遅らせていた保存を通して、済むのを待つ
    const saved = page.waitForResponse(
      (r) => r.request().method() === "POST" && r.url().endsWith("/posts"),
    );
    release();
    expect((await saved).ok()).toBe(true);

    // 保存されているので、再読み込みしてもカードのまま
    await expect
      .poll(async () => {
        await page.reload();
        return card.getAttribute("aria-pressed");
      })
      .toBe("true");
  });
});
