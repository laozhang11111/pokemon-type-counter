import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 } });

test.beforeEach(async ({ page }) => {
  await page.goto("/pokemon-counter/");
  await expect(page.getByTestId("target-summary")).toContainText("喷火龙");
});

test("switches between defense and offense matchup perspectives", async ({ page }) => {
  await expect(page.getByRole("heading", { name: "对手是谁？" })).toBeVisible();
  await expect(page.getByTestId("target-summary")).toContainText("当前对手");
  await expect(page.getByRole("heading", { name: "防守方克制结果" })).toBeVisible();
  await expect(page.getByTestId("effect-results").getByText("岩石")).toBeVisible();
  await expect(page.getByTestId("effect-results").getByText("4×", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "我方是谁 看它能克制什么属性" }).click();

  await expect(page.getByRole("heading", { name: "招式是什么属性？" })).toBeVisible();
  await expect(page.getByTestId("pokemon-search")).toHaveCount(0);
  await expect(page.getByTestId("opponent-picker")).toHaveCount(0);
  await expect(page.getByTestId("target-summary")).toContainText("当前招式属性");
  await expect(page.getByRole("heading", { name: "火属性招式克制结果" })).toBeVisible();
  await expect(page.getByTestId("effect-results")).toContainText("草");
  await expect(page.getByTestId("effect-results")).toContainText("2×");
  await expect(page.getByText("属性相克由招式属性决定")).toBeVisible();
});

test("uses a single move type and preserves the defense selection", async ({ page }) => {
  await page.getByTestId("pokemon-search").fill("gg");
  await page.getByTestId("pokemon-search").focus();
  await page.getByRole("option", { name: "耿鬼 幽灵 毒", exact: true }).click();
  await expect(page.getByTestId("target-summary")).toContainText("耿鬼");

  await page.getByRole("button", { name: "我方是谁 看它能克制什么属性" }).click();
  await page.getByRole("button", { name: "水" }).click();
  await expect(page.getByTestId("target-summary")).toContainText("水属性招式");
  await expect(page.getByRole("heading", { name: "水属性招式克制结果" })).toBeVisible();
  await expect(page.locator('.type-option[aria-pressed="true"]')).toHaveCount(1);

  await page.getByRole("button", { name: "对手是谁 看什么属性克制它" }).click();
  await expect(page.getByTestId("target-summary")).toContainText("耿鬼");
  await expect(page.getByRole("heading", { name: "防守方克制结果" })).toBeVisible();
});
