import { test, expect } from "@playwright/test";
test.use({ viewport: { width: 390, height: 844 } });
async function open(page: import("@playwright/test").Page) {
  await page.goto("/pokemon-counter/");
  await page
    .getByRole("button", { name: "按剑版地点查 天气、概率与捕捉地点" })
    .click();
  await expect(page.locator(".sword-intro")).toContainText("1,930");
}
test("shows all hierarchical locations and sorts every species by minimum rate", async ({
  page,
}) => {
  await open(page);
  await expect(page.locator(".sword-area-class")).toHaveCount(3);
  await expect(page.locator(".sword-place")).toHaveCount(40);
  await page.getByRole("button", { name: "逆鳞湖", exact: true }).click();
  await expect(page.locator(".capture-table th")).toHaveText([
    "宝可梦",
    "概率 ↑",
    "等级范围",
    "明雷 / 暗雷",
    "天气 / 方式",
  ]);
  const summary = await page
    .locator(".capture-table tbody>tr")
    .evaluateAll((rs) => {
      const rows = rs.filter(
        (r) => !r.classList.contains("capture-detail-row"),
      );
      const rates = rows.map((r) =>
        parseFloat(r.children[1].textContent ?? ""),
      );
      return {
        count: rows.length,
        unique: new Set(
          rows.map((r) => r.children[0].querySelector("strong")?.textContent),
        ).size,
        ascending: rates.every((v, i) => !i || v >= rates[i - 1]),
      };
    });
  expect(summary.count).toBeGreaterThan(20);
  expect(summary.unique).toBe(summary.count);
  expect(summary.ascending).toBe(true);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
test("filters weather and encounters, expands relationships and opens profile", async ({
  page,
}) => {
  await open(page);
  await page.getByRole("button", { name: "逆鳞湖", exact: true }).click();
  await page
    .getByRole("group", { name: "剑版天气筛选" })
    .getByRole("button", { name: "雨天", exact: true })
    .click();
  await page
    .getByRole("group", { name: "剑版遇敌方式筛选" })
    .getByRole("button", { name: "暗雷", exact: true })
    .click();
  await expect(
    page.locator(".sword-results .capture-method.visible"),
  ).toHaveCount(0);
  await page.locator(".capture-detail-button").first().click();
  await expect(page.locator(".capture-detail-row")).toContainText("雨天");
  await page.locator(".capture-pokemon").first().click();
  await expect(page.locator(".pokemon-introduction .dex-hero")).toBeVisible();
  await expect(page.locator(".dex-anchor-nav a")).toHaveCount(9);
});
test("preserves missing source locations and original battle tools", async ({
  page,
}) => {
  await open(page);
  await page
    .getByRole("button", { name: "6号道路 · 缺图", exact: true })
    .click();
  await expect(page.locator(".sword-results")).toContainText(
    "原文此处图片导入失败",
  );
  await page
    .getByRole("button", { name: "9号道路（战竞湾） · 缺图", exact: true })
    .click();
  await expect(page.locator(".sword-results")).toContainText(
    "没有可转录的表格数据",
  );
  await page.getByRole("button", { name: "对手是谁 看什么属性克制它" }).click();
  await expect(page.getByTestId("target-summary")).toContainText("喷火龙");
  await expect(page.getByTestId("effect-results")).toContainText("4×");
});
