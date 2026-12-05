import { expect, test, type Page } from "@playwright/test";
import { signupAndLogin } from "./helpers";

/** /home から投稿する(グループに参加していないので、確認なしで非公開の投稿になる) */
async function writePost(page: Page, title: string, body: string) {
  await page.goto("/home");
  await page.getByLabel("タイトル").fill(title);
  await page.getByLabel("本文").fill(body);
  await page.getByRole("button", { name: "投稿する" }).click();
  await expect(page).toHaveURL(/\/posts\/[0-9a-f-]{36}/);
}

test.describe("投稿一覧の検索", () => {
  test("入力が止まると検索し、タイトルか本文に含まれる投稿だけが並ぶ", async ({ page }) => {
    await signupAndLogin(page);
    await writePost(page, "朝の日記", "ジョギングをした");
    await writePost(page, "夜のメモ", "読書をした");

    await page.goto("/posts");
    const list = page.getByRole("main");
    await expect(list.getByText("朝の日記")).toBeVisible();
    await expect(list.getByText("夜のメモ")).toBeVisible();

    // ふだんは検索欄を出さず、虫眼鏡を押すと出る
    const searchBox = page.getByRole("searchbox", { name: "投稿を検索" });
    await expect(searchBox).toBeHidden();
    await page.getByRole("button", { name: "検索", exact: true }).click();
    await expect(searchBox).toBeFocused();

    // 本文の言葉でも探せる
    await searchBox.fill("読書");
    await expect(page).toHaveURL(/\/posts\?q=%E8%AA%AD%E6%9B%B8/);
    await expect(list.getByText("夜のメモ")).toBeVisible();
    await expect(list.getByText("朝の日記")).toBeHidden();

    // 再読み込みしても、検索欄が開いたまま、検索した状態が残る
    await page.reload();
    await expect(searchBox).toHaveValue("読書");
    await expect(list.getByText("朝の日記")).toBeHidden();

    // 消すと、すべての投稿に戻る
    await searchBox.fill("");
    await expect(page).toHaveURL(/\/posts$/);
    await expect(list.getByText("朝の日記")).toBeVisible();

    // 検索中に虫眼鏡をもう一度押すと、検索をやめて閉じる
    await searchBox.fill("読書");
    await expect(page).toHaveURL(/\?q=/);
    await page.getByRole("button", { name: "検索をやめる" }).click();
    await expect(searchBox).toBeHidden();
    await expect(page).toHaveURL(/\/posts$/);
    await expect(list.getByText("朝の日記")).toBeVisible();
  });

  test("一致しなければ「一致する投稿はありません」と出す(% はただの文字として探す)", async ({
    page,
  }) => {
    await signupAndLogin(page);
    await writePost(page, "朝の日記", "ジョギングをした");

    await page.goto("/posts");
    await page.getByRole("button", { name: "検索", exact: true }).click();
    await page.getByRole("searchbox", { name: "投稿を検索" }).fill("%");

    await expect(page.getByText("「%」に一致する投稿はありません")).toBeVisible();
  });

  test("グループページでも、そのグループの投稿を検索できる(日付に関係なく探す)", async ({
    page,
  }) => {
    await signupAndLogin(page);
    await page.goto("/groups/new");
    await page.getByLabel("グループ名").fill("検索するグループ");
    await page.getByRole("button", { name: "作成する" }).click();
    await expect(page).toHaveURL(/\/groups\/\d+$/);
    const groupUrl = page.url();

    // グループに投稿する(投稿先でグループを選ぶ)
    for (const [title, body] of [
      ["朝の日記", "ジョギングをした"],
      ["夜のメモ", "読書をした"],
    ]) {
      await page.goto("/home");
      await page.getByLabel("タイトル").fill(title);
      await page.getByLabel("本文").fill(body);
      await page.getByRole("button", { name: "投稿先" }).click();
      await page.getByRole("button", { name: "検索するグループ" }).click();
      await page.keyboard.press("Escape");
      await page.getByRole("button", { name: "投稿する" }).click();
      await expect(page).toHaveURL(/\/posts\/[0-9a-f-]{36}/);
    }

    await page.goto(groupUrl);
    const list = page.getByRole("main");
    await page.getByRole("button", { name: "検索", exact: true }).click();
    const searchBox = page.getByRole("searchbox", { name: "投稿を検索" });
    await searchBox.fill("ジョギング");
    await expect(page).toHaveURL(/\/groups\/\d+\?q=/);
    await expect(list.getByText("朝の日記")).toBeVisible();
    await expect(list.getByText("夜のメモ")).toBeHidden();

    // 検索をやめると、ふだんのグループページ(今日の日付ごと)に戻る
    await page.getByRole("button", { name: "検索をやめる" }).click();
    await expect(page).toHaveURL(/\/groups\/\d+$/);
    await expect(list.getByText("夜のメモ")).toBeVisible();
  });
});
