import { expect, test } from "@playwright/test";
import { signupAndLogin } from "./helpers";

test.describe("投稿一覧のページ分け(もっと見る)", () => {
  test("最初は20件で、「もっと見る」で続きが下に足され、終わったらボタンが消える", async ({
    page,
  }) => {
    // 記事を21件作るので、時間を長めにとる
    test.setTimeout(120_000);
    await signupAndLogin(page);

    // グループに参加していないので、確認なしで非公開の投稿になる
    for (let i = 1; i <= 21; i++) {
      await page.goto("/home");
      await page.getByLabel("タイトル").fill(`記事${String(i).padStart(2, "0")}`);
      await page.getByLabel("本文").fill("本文です");
      await page.getByRole("button", { name: "投稿する" }).click();
      await expect(page).toHaveURL(/\/posts\/[0-9a-f-]{36}/);
    }

    await page.goto("/posts");
    const posts = page.getByRole("main").getByRole("link", { name: /^記事\d\d/ });

    // 新しい順に20件。一番古い「記事01」はまだ出ない
    await expect(posts).toHaveCount(20);
    await expect(posts.first()).toContainText("記事21");
    await expect(page.getByRole("link", { name: /^記事01/ })).toHaveCount(0);

    await page.getByRole("button", { name: "もっと見る" }).click();

    // 続きの1件が一番下に足され、続きが無いのでボタンは消える
    await expect(posts).toHaveCount(21);
    await expect(posts.last()).toContainText("記事01");
    await expect(page.getByRole("button", { name: "もっと見る" })).toBeHidden();
  });
});
