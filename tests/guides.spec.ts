import { test, expect } from "@playwright/test";

test("opens the guide from the fifth tab without changing battle selection", async ({
  page,
  context,
}) => {
  await page.goto("/pokemon-counter/");
  await page.getByRole("button", { name: "攻略 通关队伍与对战指南" }).click();
  const entry = page.getByRole("link", { name: /剑盾「制约比试」/ });
  await expect(entry).toHaveAttribute(
    "href",
    "/pokemon-counter/guides/restricted-sparring/",
  );
  const popup = context.waitForEvent("page");
  await entry.click();
  const guide = await popup;
  await expect(
    guide.getByRole("heading", { name: "剑盾「制约比试」", exact: true }),
  ).toBeVisible();
  await expect(guide.locator(".guide-team")).toHaveCount(18);
  await expect(guide.locator(".guide-team-table tbody tr")).toHaveCount(54);
  await guide.reload();
  await expect(guide.locator(".guide-team-table tbody tr")).toHaveCount(54);
  await page.getByRole("button", { name: "对手是谁 看什么属性克制它" }).click();
  await expect(page.getByTestId("target-summary")).toContainText("喷火龙");
});

test("shows all types, four moves per Pokemon, and mobile tables without page overflow", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/pokemon-counter/guides/restricted-sparring/");
  await expect(page.locator(".guide-type-nav a")).toHaveCount(18);
  await expect(page.locator(".guide-moves li")).toHaveCount(216);
  for (const section of await page.locator(".guide-team").all()) {
    await expect(section.locator("tbody tr")).toHaveCount(3);
    await expect(section.locator("thead th")).toHaveText([
      "顺序",
      "宝可梦",
      "携带技能",
      "携带道具",
    ]);
    await expect(section.locator(".guide-order")).toHaveText(["1", "2", "3"]);
  }
  await page.getByRole("link", { name: "妖精", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "妖精属性队伍" }),
  ).toBeInViewport();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.getByRole("link", { name: "← 攻略目录" }).click();
  await expect(
    page.getByRole("button", { name: "攻略 通关队伍与对战指南" }),
  ).toHaveAttribute("aria-pressed", "true");
});
