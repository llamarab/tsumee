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
  test("写真を選んで丸く切り取ると、アイコンが写真になる", async ({ page }) => {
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

  test("管理者はグループのアイコンを写真にでき、メンバーのサイドバーにも出る", async ({
    browser,
  }) => {
    const ownerContext = await browser.newContext({
      permissions: ["clipboard-read", "clipboard-write"],
    });
    const owner = await ownerContext.newPage();
    await signupAndLogin(owner);
    await owner.goto("/groups/new");
    await owner.getByLabel("グループ名").fill("写真のグループ");
    await owner.getByRole("button", { name: "作成する" }).click();
    await expect(owner).toHaveURL(/\/groups\/\d+/);
    const groupUrl = owner.url();
    await owner.getByRole("button", { name: "グループのメニュー" }).click();
    await owner.getByRole("button", { name: "招待" }).click();
    await owner.getByRole("button", { name: "コード" }).click();
    await expect(owner.getByText("コピー済み")).toBeVisible();
    const code = await owner.evaluate(() => navigator.clipboard.readText());

    // 編集画面のアイコンを押して写真を選び、切り取って保存する
    await owner.goto(`${groupUrl}/edit`);
    await owner.getByTestId("avatar-file").setInputFiles(PHOTO);
    const crop = owner.getByRole("dialog", { name: "アイコンの写真" });
    await crop.getByRole("button", { name: "保存する" }).click();
    await expect(owner.getByText("アイコンを変更しました")).toBeVisible();

    const icon = owner.getByRole("img", { name: "写真のグループのアイコン" });
    await expect(icon.first()).toBeVisible();
    const src = await icon.first().getAttribute("src");
    expect(src).toMatch(/^\/api\/groups\/\d+\/avatar\?v=[0-9a-f]{16}$/);

    // メンバーでない人には見えない
    const otherContext = await browser.newContext();
    const other = await otherContext.newPage();
    await signupAndLogin(other);
    expect((await other.request.get(src!)).status()).toBe(404);

    // 参加すると、サイドバーのグループのアイコンが写真になる。
    // ふつうのメンバーは編集画面を開けない(グループのページに戻される)
    await other.goto(`/join/${code}`);
    await other.getByRole("button", { name: "参加する" }).click();
    await expect(other).toHaveURL(/\/groups\/\d+/);
    // (グループのページなので、見出しの横とサイドバーの2か所に出る)
    await expect(other.getByRole("img", { name: "写真のグループのアイコン" })).toHaveCount(2);
    await other.goto(`${groupUrl}/edit`);
    await expect(other).toHaveURL(groupUrl);

    await ownerContext.close();
    await otherContext.close();
  });

  test("グループを作るときに写真を選ぶと、ページの見出しの横とサイドバーのアイコンが写真になる", async ({
    page,
  }) => {
    await signupAndLogin(page);
    await page.goto("/groups/new");
    await page.getByLabel("グループ名").fill("作成時の写真");

    // 選んで切り取っても、作るまでは送らない(選んだ写真がアイコンに出る)
    await page.getByTestId("avatar-file").setInputFiles(PHOTO);
    await page
      .getByRole("dialog", { name: "アイコンの写真" })
      .getByRole("button", { name: "保存する" })
      .click();
    await expect(page.getByRole("img", { name: "選んだアイコンの写真" })).toBeVisible();
    await page.getByRole("button", { name: "作成する" }).click();

    await expect(page).toHaveURL(/\/groups\/\d+$/);
    await expect(page.getByText("グループを作成しました", { exact: true })).toBeVisible();
    // 見出し(グループ名)の横と、サイドバーの2か所
    await expect(page.getByRole("img", { name: "作成時の写真のアイコン" })).toHaveCount(2);
    await expect(
      page.getByRole("main").getByRole("img", { name: "作成時の写真のアイコン" }),
    ).toBeVisible();
  });
});
