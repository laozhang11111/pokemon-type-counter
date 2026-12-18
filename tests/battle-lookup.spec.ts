import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 } });

test("looks up a move with version-specific level and methods", async ({ page }) => {
  await page.goto("/pokemon-counter/");
  await page.getByRole("button", { name: /特型和技能介绍/ }).click();
  await expect(page.getByRole("heading", { name: "招式是什么属性？" })).toHaveCount(0);
  const search = page.getByRole("textbox", { name: "搜索特性或招式" });
  await search.fill("shi wan fu te");
  await search.press("Enter");
  await expect(page.getByRole("heading", { name: /十万伏特/ })).toBeVisible();
  await page.getByRole("textbox", { name: "筛选宝可梦" }).fill("皮卡丘");
  const pikachu = page.getByRole("row").filter({ hasText: /皮卡丘/ }).first();
  await expect(pikachu).toContainText("Lv. 36 · 招式学习器 TM126");
  await page.getByRole("button", { name: "剑盾", exact: true }).click();
  await expect(pikachu).toContainText("Lv. 36 · 招式记录 TR08");
  await page.getByRole("button", { name: "宝冠军", exact: true }).click();
  await expect(page.getByRole("row").filter({ hasText: /皮卡丘/ }).first()).toContainText("对战训练");
  await expect(page.getByText(/无需升级解锁/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test("shows hidden abilities and descriptions for the selected game", async ({ page }) => {
  await page.goto("/pokemon-counter/?tab=battle");
  const search = page.getByRole("textbox", { name: "搜索特性或招式" });
  await search.fill("避雷针");
  await search.press("Enter");
  await page.getByRole("textbox", { name: "筛选宝可梦" }).fill("0025");
  await expect(page.getByRole("row").filter({ hasText: /皮卡丘/ }).first()).toContainText("隐藏特性（梦特）");
  await expect(page.getByText("特性没有学习等级。")).toBeVisible();
  await search.fill("Intrepid Sword");
  await search.press("Enter");
  await expect(page.getByRole("heading", { name: /不挠之剑/ })).toBeVisible();
  await expect(page.getByRole("row").filter({ hasText: /苍响/ }).first()).toContainText("普通特性");
  await page.getByRole("button", { name: "宝冠军", exact: true }).click();
  await expect(page.getByText("这个版本暂无符合条件的宝可梦记录。")).toBeVisible();
});

test("shows shared mechanics once and compares verified version differences", async ({ page }) => {
  await page.goto("/pokemon-counter/?tab=battle");
  const search = page.getByRole("textbox", { name: "搜索特性或招式" });
  await search.fill("威吓");
  await search.press("Enter");
  await expect(page.getByText(/攻击降低 1 级/)).toHaveCount(1);
  const differences = page.getByRole("region", { name: "版本差异" });
  await expect(differences).toContainText("双打结算");
  await expect(differences).not.toContainText("攻击降低 1 级");
  await expect(page.getByText(/精神力、迟钝、我行我素、胆量/)).toBeVisible();

  await search.fill("岩崩");
  await search.press("Enter");
  await expect(page.getByText("基础威力", { exact: true })).toBeVisible();
  await expect(page.getByText("75", { exact: true })).toBeVisible();
  await expect(differences).toContainText("95%");
  await expect(differences).toContainText("有 30% 的概率使目标畏缩");
  await expect(differences).toContainText("有 20% 的概率使每个命中的目标畏缩");

  await search.fill("地球上投");
  await search.press("Enter");
  await expect(differences).toContainText("数值等于使用者的等级");
  await expect(differences).toContainText("固定扣除目标 50 HP");
  await expect(page.getByText("幽灵属性。", { exact: true })).toBeVisible();
});

test("does not add a version difference section for identical mechanics", async ({ page }) => {
  await page.goto("/pokemon-counter/?tab=battle");
  const search = page.getByRole("textbox", { name: "搜索特性或招式" });
  await search.fill("剑舞");
  await search.press("Enter");
  await expect(page.getByText("使自己的攻击提高 2 级。", { exact: true })).toHaveCount(1);
  await expect(page.getByRole("region", { name: "版本差异" })).toHaveCount(0);
});
