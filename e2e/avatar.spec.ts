import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { signupAndLogin } from "./helpers";

// テスト用の写真(オレンジの丸の顔)
const PHOTO = path.resolve("e2e/fixtures/avatar.png");

/** アカウントのポップアップを開く */
async function openAccount(page: Page) {
  await page.getByRole("button", { name: "アカウントと設定" }).click();
  await expect(page.getByRole("dialog", { name: "アカウントと設定" })).toBeVisible();
}

/** 写真を選んで、切り取りの画面で保存する */
async function uploadPhoto(page: Page) {
  await openAccount(page);
  await page.getByTestId("avatar-file").setInputFiles(PHOTO);
  const crop = page.getByRole("dialog", { name: "アイコンの写真" });
  await expect(crop).toBeVisible();
  await crop.getByRole("button", { name: "保存する" }).click();
  await expect(page.getByText("アイコンを変更しました")).toBeVisible();
  await expect(crop).toBeHidden();
}

test.describe("アイコンの写真", () => {
  test("写真を選んで丸く切り取ると、アイコンが写真になる。外すと頭文字に戻る", async ({ page }) => {
    const user = await signupAndLogin(page);
    await uploadPhoto(page);

    // サイドバーとポップアップのアイコンが写真になる
    const icon = page.getByRole("img", { name: `${user.username}のアイコン` });
    await expect(icon.first()).toBeVisible();
    const src = await icon.first().getAttribute("src");
    expect(src).toMatch(/^\/api\/users\/\d+\/avatar\?v=[0-9a-f]{16}$/);

    // 画像は 256×256 の WebP で、ブラウザに覚えさせる設定が付いている
    const res = await page.request.get(src!);
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toBe("image/webp");
    expect(res.headers()["cache-control"]).toContain("private");

    // 外すと、頭文字に戻る
    await page.getByRole("button", { name: "アイコンの写真を外す" }).click();
    await expect(page.getByText("アイコンの写真を外しました")).toBeVisible();
    await expect(icon).toHaveCount(0);
    await expect(page.getByRole("button", { name: "アイコンの写真を外す" })).toBeHidden();
  });

  test("画像でないファイルは、切り取りの画面を開かずに知らせる", async ({ page }) => {
    await signupAndLogin(page);
    await openAccount(page);
    await page.getByTestId("avatar-file").setInputFiles({
      name: "memo.png",
      mimeType: "image/png",
      buffer: Buffer.from("画像ではない"),
    });
    await expect(page.getByText("この画像は読み込めませんでした")).toBeVisible();
    await expect(page.getByRole("dialog", { name: "アイコンの写真" })).toBeHidden();
  });

  test("写真は同じグループの人には見え、関係のない人やログインしていない人には見えない", async ({
    browser,
  }) => {
    // 写真を設定して、グループを作る人
    const ownerContext = await browser.newContext({
      permissions: ["clipboard-read", "clipboard-write"],
    });
    const owner = await ownerContext.newPage();
    const ownerUser = await signupAndLogin(owner);
    await uploadPhoto(owner);
    await owner.keyboard.press("Escape");
    const src = await owner
      .getByRole("img", { name: `${ownerUser.username}のアイコン` })
      .first()
      .getAttribute("src");

    await owner.goto("/groups/new");
    await owner.getByLabel("グループ名").fill("アイコンのグループ");
    await owner.getByRole("button", { name: "作成する" }).click();
    await expect(owner).toHaveURL(/\/groups\/\d+/);
    await owner.getByRole("button", { name: "グループのメニュー" }).click();
    await owner.getByRole("button", { name: "招待" }).click();
    await owner.getByRole("button", { name: "コード" }).click();
    await expect(owner.getByText("コピー済み")).toBeVisible();
    const code = await owner.evaluate(() => navigator.clipboard.readText());

    // 関係のない人には見えない(写真があるかどうかも分からないよう、404)
    const strangerContext = await browser.newContext();
    const stranger = await strangerContext.newPage();
    await signupAndLogin(stranger);
    expect((await stranger.request.get(src!)).status()).toBe(404);

    // グループに入ると、サイドバーのメンバーのアイコンに写真が出て、画像も読める
    await stranger.goto(`/join/${code}`);
    await stranger.getByRole("button", { name: "参加する" }).click();
    await expect(stranger).toHaveURL(/\/groups\/\d+/);
    await expect(
      stranger.getByRole("img", { name: `${ownerUser.username}のアイコン` }).first(),
    ).toBeVisible();
    expect((await stranger.request.get(src!)).status()).toBe(200);

    // ログインしていなければ 401
    const guestContext = await browser.newContext();
    expect((await guestContext.request.get(new URL(src!, owner.url()).href)).status()).toBe(401);

    await ownerContext.close();
    await strangerContext.close();
    await guestContext.close();
  });
});
