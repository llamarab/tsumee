import { expect, test, type Page } from "@playwright/test";
import { signupAndLogin } from "./helpers";

/** グループを作り、ランチャーの「招待 → コード」で招待コードをコピーして返す */
async function createGroupAndCopyCode(page: Page, name: string): Promise<string> {
  await page.goto("/groups/new");
  await page.getByLabel("グループ名").fill(name);
  await page.getByRole("button", { name: "作成する" }).click();
  await expect(page).toHaveURL(/\/groups\/\d+/);

  await page.getByRole("button", { name: "グループのメニュー" }).click();
  await page.getByRole("button", { name: "招待" }).click();
  await page.getByRole("button", { name: "コード" }).click();
  await expect(page.getByText("コピー済み")).toBeVisible();
  return page.evaluate(() => navigator.clipboard.readText());
}

test.describe("グループの脱退", () => {
  test("ランチャーの「脱退」から、確認して抜けられる。作成者には「脱退」が出ない", async ({
    browser,
  }) => {
    // 作成者
    const ownerContext = await browser.newContext({
      permissions: ["clipboard-read", "clipboard-write"],
    });
    const owner = await ownerContext.newPage();
    await signupAndLogin(owner);
    const code = await createGroupAndCopyCode(owner, "脱退テストのグループ");
    await owner.getByRole("button", { name: "戻る" }).click();
    await expect(owner.getByRole("button", { name: "メンバー" })).toBeVisible();
    await expect(owner.getByRole("button", { name: "脱退" })).toBeHidden();

    // 参加した人
    const memberContext = await browser.newContext();
    const member = await memberContext.newPage();
    await signupAndLogin(member);
    await member.goto(`/join/${code}`);
    await member.getByRole("button", { name: "参加する" }).click();
    await expect(member).toHaveURL(/\/groups\/\d+/);
    const groupUrl = member.url();

    // ページの下には、もう「抜ける」ボタンは無い
    await expect(member.getByRole("button", { name: "このグループを抜ける" })).toBeHidden();

    await member.getByRole("button", { name: "グループのメニュー" }).click();
    await member.getByRole("button", { name: "脱退" }).click();
    await expect(member.getByText("「脱退テストのグループ」から抜けますか?")).toBeVisible();
    await member.getByRole("button", { name: "抜ける" }).click();

    await expect(member).toHaveURL(/\/home$/);
    await expect(member.getByText("グループを抜けました")).toBeVisible();
    // 抜けたグループのページは、もう見られない
    await member.goto(groupUrl);
    await expect(member.getByRole("heading", { name: "ページが見つかりません" })).toBeVisible();

    await ownerContext.close();
    await memberContext.close();
  });
});
