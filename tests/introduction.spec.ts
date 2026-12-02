import { test, expect } from "@playwright/test";
test.use({ viewport: { width: 390, height: 844 } });
async function openIntro(page: import("@playwright/test").Page) {
  await page.goto("/pokemon-counter/");
  await page
    .getByRole("button", { name: "宝可梦介绍 图鉴、获取与对战配置" })
    .click();
  await expect(page.locator(".dex-hero")).toContainText("喷火龙");
}
test("introduces level-50 stats, sex, ordered chapters and independent nature", async ({
  page,
}) => {
  await openIntro(page);
  await expect(page.locator(".dex-anchor-nav a")).toHaveCount(9);
  const tabs = await page
    .locator(".perspective-switch button")
    .evaluateAll((bs) => bs.map((b) => b.getBoundingClientRect().top));
  expect(new Set(tabs).size).toBe(3);
  await expect(page.locator(".dex-section")).toHaveCount(9);
  await expect(page.locator(".dex-stats")).toContainText("153");
  await expect(page.locator("#dex-2")).toContainText("雌性 12.5%");
  await expect(page.locator("#dex-3")).toContainText("隐藏特性 · 梦特");
  await expect(page.locator("#dex-3")).toContainText("1/8");
  await page.locator("#dex-9 .dex-nature-button").first().click();
  await expect(page.locator(".dex-stats")).toContainText("141");
  await page.getByRole("link", { name: "1 基础信息", exact: true }).click();
  await expect(page.locator("#dex-heading-1")).toBeInViewport();
  await page.getByRole("button", { name: "对手是谁 看什么属性克制它" }).click();
  await expect(page.getByTestId("target-summary")).toContainText("喷火龙");
  await expect(page.getByTestId("effect-results")).toContainText("4×");
});
test("keeps female form statistics independent and switches format", async ({
  page,
}) => {
  await openIntro(page);
  await page
    .getByRole("combobox", { name: "搜索介绍宝可梦" })
    .fill("indeedee-female");
  await page.getByRole("option").first().click();
  await expect(page.locator(".dex-hero")).toContainText("爱管侍（雌性的样子）");
  await expect(page.locator("#dex-8")).toContainText("#90");
  await expect(page.locator("#dex-8")).toContainText("#5");
  await page
    .getByRole("group", { name: "介绍统计赛制" })
    .getByRole("button", { name: "双打", exact: true })
    .click();
  await expect(
    page
      .getByRole("group", { name: "介绍统计赛制" })
      .getByRole("button", { name: "双打", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#dex-5 .dex-history-tag")).toContainText(
    "朱／紫 · 双打",
  );
  await expect(page.locator("#dex-5 .dex-move").first()).toBeVisible();
});
test("Violet acquisition shows evolution route and the task condition", async ({
  page,
}) => {
  await openIntro(page);
  await expect(page.locator("#dex-7 input")).toHaveCount(0);
  await expect(page.locator("#dex-7 .dex-version-switch")).toHaveCount(0);
  await expect(page.locator("#dex-7 .capture-table-hint")).toHaveCount(0);
  await expect(page.locator("#dex-7")).toContainText("剑版");
  await expect(page.locator("#dex-7")).toContainText("紫版");
  await expect(page.locator("#dex-7")).toContainText("草原区");
  await expect(page.locator("#dex-7")).toContainText("联盟社");
  await expect(page.locator("#dex-7")).toContainText("55 - 67");
  await page.locator("#dex-3 details").last().locator("summary").click();
  await expect(page.locator("#dex-3 details").last()).toContainText(
    "特攻变为 1.5 倍",
  );
  await expect(page.locator("#dex-7")).not.toContainText("Den");
});
test("non-ranked and genderless Pokemon do not inherit false recommendations", async ({
  page,
}) => {
  await openIntro(page);
  await page.getByRole("combobox", { name: "搜索介绍宝可梦" }).fill("shedinja");
  await page.getByRole("option").first().click();
  await expect(page.locator("#dex-2")).toContainText("无性别");
  await expect(page.locator("#dex-1 .dex-stats>div").first()).toContainText(
    "1",
  );
  await expect(page.locator("#dex-8")).toContainText("暂无排名");
  await expect(page.locator("#dex-6")).toContainText("无签证");
  await expect(page.locator("#dex-7")).toContainText("暂无获取记录");
});
test("mobile width has no horizontal overflow and search supports pinyin keyboard selection", async ({
  page,
}) => {
  await openIntro(page);
  await page.getByRole("combobox", { name: "搜索介绍宝可梦" }).fill("genggui");
  await page.getByRole("combobox", { name: "搜索介绍宝可梦" }).press("Enter");
  await expect(page.locator(".dex-hero")).toContainText("耿鬼");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.getByRole("link", { name: "9 推荐性格", exact: true }).click();
  await expect(page.locator("#dex-heading-9")).toBeInViewport();
});

test("keeps suggestions mounted when a WebView blurs before option click", async ({
  page,
}) => {
  await openIntro(page);
  const input = page.getByRole("combobox", { name: "搜索介绍宝可梦" });
  await input.fill("genggui");
  const option = page.getByRole("option").first();
  await expect(option).toContainText("耿鬼");
  // Reproduce WebViews that move focus before dispatching the option's click.
  await input.evaluate((el) => el.blur());
  await option.click();
  await expect(page.locator(".dex-hero")).toContainText("耿鬼");
  await expect(page.getByRole("option")).toHaveCount(0);
});

test("selects a Pokemon with touch input", async ({ browser }) => {
  const context = await browser.newContext({
    hasTouch: true,
    viewport: { width: 390, height: 844 },
  });
  const page = await context.newPage();
  await openIntro(page);
  await page.getByRole("combobox", { name: "搜索介绍宝可梦" }).fill("pikachu");
  await page.getByRole("option").first().tap();
  await expect(page.locator(".dex-hero")).toContainText("皮卡丘");
  await expect(page.getByRole("option")).toHaveCount(0);
  await context.close();
});

test("fills missing Amoonguss recommendations without inventing Champions rankings", async ({
  page,
}) => {
  await openIntro(page);
  await page
    .getByRole("combobox", { name: "搜索介绍宝可梦" })
    .fill("amoonguss");
  await page.getByRole("option").first().click();
  await expect(page.locator(".dex-hero")).toContainText("败露球菇");
  await expect(page.locator("#dex-4")).toContainText("朱／紫 · 单打 BSS G");
  await expect(page.locator("#dex-5 .dex-move").first()).toContainText(
    "蘑菇孢子",
  );
  await expect(page.locator("#dex-8")).toContainText("暂无排名");
  await expect(
    page.locator("#dex-3 .dex-ability-kind.is-normal svg"),
  ).toHaveCount(1);
  await expect(
    page.locator("#dex-3 .dex-ability-kind.is-hidden svg"),
  ).toHaveCount(1);
  await page
    .getByRole("group", { name: "介绍统计赛制" })
    .getByRole("button", { name: "双打", exact: true })
    .click();
  await expect(page.locator("#dex-5")).toContainText("朱／紫 · 双打 VGC G");
  const spore = page
    .locator("#dex-5 .dex-move")
    .filter({ has: page.getByRole("heading", { name: /蘑菇孢子/ }) });
  const details = spore.locator("details");
  await expect(details).not.toHaveAttribute("open");
  await details.locator("summary").click();
  await expect(details).toContainText("防尘护目镜");
  await expect(details).toContainText("选择一只相邻宝可梦");
  await expect(page.locator("#dex-4 .dex-choice").first()).toContainText(
    "凸凸头盔",
  );
});

test("prefers Scarlet/Violet recommendations and keeps move details collapsed", async ({
  page,
}) => {
  await openIntro(page);
  await expect(page.locator("#dex-5 .dex-history-tag")).toContainText(
    "朱／紫 · 单打 BSS G",
  );
  await expect(page.locator("#dex-5 .dex-move").first()).toContainText("过热");
  await expect(page.locator("#dex-5 .dex-move").first()).toContainText(
    "81.3% 采用率",
  );
  await expect(page.locator("#dex-5 .dex-move-details[open]")).toHaveCount(0);
});

test("falls back to Sword/Shield, then Champions, without crossing forms", async ({
  page,
}) => {
  await openIntro(page);
  await page
    .getByRole("combobox", { name: "搜索介绍宝可梦" })
    .fill("aegislash-shield");
  await page.getByRole("option").first().click();
  await expect(page.locator("#dex-5 .dex-history-tag")).toContainText(
    "剑／盾 · 单打 OU",
  );
  await expect(page.locator("#dex-5 .dex-move").first()).toContainText(
    "影子偷袭",
  );
  await page.getByRole("combobox", { name: "搜索介绍宝可梦" }).fill("beedrill");
  await page.getByRole("option").first().click();
  await expect(page.locator(".dex-hero")).toContainText("大针蜂");
  await expect(page.locator("#dex-5 .dex-history-tag")).toHaveCount(0);
  await expect(page.locator("#dex-5 .dex-move")).toHaveCount(10);
});

test("uses audited mainline base stats instead of mismatched imported forms", async ({
  page,
}) => {
  await openIntro(page);
  await page
    .getByRole("combobox", { name: "搜索介绍宝可梦" })
    .fill("landorus-therian");
  await page.getByRole("option").first().click();
  await expect(page.locator(".dex-hero")).toContainText("土地云");
  await expect(page.locator(".dex-stats")).toContainText("种族值 91");
  await expect(page.locator(".dex-stats")).not.toContainText("种族值 300");
  await page
    .getByRole("combobox", { name: "搜索介绍宝可梦" })
    .fill("sandslash");
  await page.getByRole("option").first().click();
  await expect(page.locator(".dex-hero")).toContainText("穿山王");
  await expect(page.locator(".dex-stats")).toContainText("种族值 110");
  await expect(page.locator("#dex-3")).toContainText("沙隐");
});

test("introduces regional forms as separate Pokemon with independent types and stats", async ({
  page,
}) => {
  await openIntro(page);
  const search = page.getByRole("combobox", { name: "搜索介绍宝可梦" });
  await search.fill("sandslash");
  await expect(page.getByRole("option")).toHaveCount(2);
  await page.getByRole("option").first().click();
  await expect(page.locator(".dex-hero .dex-type-row")).toHaveText("地面");
  await expect(page.locator(".dex-stats")).toContainText("种族值 110");
  await expect(page.locator("#dex-3")).toContainText("沙隐");
  await search.fill("sandslash-alola");
  await page.getByRole("option").first().click();
  await expect(page.locator(".dex-hero")).toContainText(
    "穿山王（阿罗拉的样子）",
  );
  await expect(page.locator(".dex-hero .dex-type-row")).toHaveText("冰钢");
  await expect(page.locator(".dex-stats")).toContainText("种族值 120");
  await expect(page.locator("#dex-3")).toContainText("雪隐");
  await search.fill("arcanine-hisui");
  await page.getByRole("option").first().click();
  await expect(page.locator(".dex-hero")).toContainText("洗翠");
  await expect(page.locator(".dex-hero .dex-type-row")).toHaveText("火岩石");
});

test("does not borrow base-form recommendations or rank for Mega forms", async ({
  page,
}) => {
  await openIntro(page);
  await page
    .getByRole("combobox", { name: "搜索介绍宝可梦" })
    .fill("charizard-mega-x");
  await page.getByRole("option").first().click();
  await expect(page.locator(".dex-hero")).toContainText("超级喷火龙Ｘ");
  await expect(page.locator("#dex-4 .dex-choice")).toHaveCount(0);
  await expect(page.locator("#dex-5 .dex-move")).toHaveCount(0);
  await expect(page.locator("#dex-8")).not.toContainText("#15");
  await expect(page.locator("#dex-8")).toContainText("暂无排名");
});
