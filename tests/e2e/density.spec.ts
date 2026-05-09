import { expect, test, type Page } from "@playwright/test";

function quoteResult(index: number) {
  const overseas = index % 3 === 0;
  return {
    pricing_plan_id: `00000000-0000-0000-0000-${String(index + 1).padStart(12, "0")}`,
    vendor: {
      slug: `vendor-${index}`,
      name_zh: overseas ? `OpenAI ${index}` : `DeepSeek ${index}`,
      name_en: `Vendor ${index}`,
      category: overseas ? "overseas_model" : "domestic_model",
    },
    product: { slug: `model-${index}`, name: `Model ${index}`, type: "model_api" },
    plan: { slug: `model-${index}`, name: `Model ${index} API`, billing_model: "per_token" },
    monthly_total_native: 100 + index,
    monthly_total_display: 100 + index,
    model_name: `model-${index}`,
    unit_price_native: 1 + index / 10,
    unit_price_display: 1 + index / 10,
    unit_price_summary: `¥${index + 1} / ¥${index + 2} per 1M`,
    native_currency: "CNY",
    fx_rate_used: 1,
    fx_rate_date: "2026-05-08",
    breakdown: { input_cost: 40 + index, output_cost: 60 + index },
    assumptions: [`按模型 model-${index} 计价`],
    confidence: "high",
    data_freshness_days: 1,
    source_url: `https://example.com/model-${index}`,
  };
}

async function mockQuoteResults(page: Page) {
  await page.route("**/api/quote", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        elapsed_ms: 12,
        results: Array.from({ length: 24 }, (_, index) => quoteResult(index)),
      }),
    });
  });
}

async function visibleBodyRows(page: Page) {
  return page.locator("tbody tr").evaluateAll((rows) => {
    const viewportHeight = window.innerHeight;
    return rows.filter((row) => {
      const rect = row.getBoundingClientRect();
      return rect.height > 0 && rect.top >= 0 && rect.bottom <= viewportHeight;
    }).length;
  });
}

test("density toggle persists across calculator and admin routes", async ({ page }) => {
  await mockQuoteResults(page);
  await page.goto("/calculator");

  const calculatorShell = page.getByTestId("calculator-workspace");
  await expect(calculatorShell).toHaveAttribute("data-density", "comfortable");

  await page.getByRole("button", { name: /紧凑模式/ }).click();
  await expect(calculatorShell).toHaveAttribute("data-density", "compact");
  await expect
    .poll(() => page.evaluate(() => window.localStorage.getItem("ai-eval-hub-density")))
    .toBe("compact");

  await page.goto("/admin");
  const adminShell = page.getByTestId("admin-workspace");
  await expect(adminShell).toHaveAttribute("data-density", "compact");

  await page.reload();
  await expect(adminShell).toHaveAttribute("data-density", "compact");

  await page.getByRole("button", { name: /舒适模式/ }).click();
  await expect(adminShell).toHaveAttribute("data-density", "comfortable");
});

test("compact density shows more calculator result rows above the fold", async ({ page }) => {
  await mockQuoteResults(page);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/calculator");
  await expect(page.locator("tbody tr")).toHaveCount(24);

  const comfortableRows = await visibleBodyRows(page);
  const comfortableHeight = await page.locator("tbody tr").first().evaluate((row) => row.getBoundingClientRect().height);

  await page.getByRole("button", { name: /紧凑模式/ }).click();
  await expect(page.getByTestId("calculator-workspace")).toHaveAttribute("data-density", "compact");

  const compactRows = await visibleBodyRows(page);
  const compactHeight = await page.locator("tbody tr").first().evaluate((row) => row.getBoundingClientRect().height);

  expect(compactHeight).toBeLessThan(comfortableHeight);
  expect(compactRows).toBeGreaterThan(comfortableRows);
});

test("compact density keeps mobile controls usable", async ({ page }) => {
  await mockQuoteResults(page);
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto("/calculator");

  await page.getByRole("button", { name: /紧凑模式/ }).click();
  await expect(page.getByTestId("calculator-workspace")).toHaveAttribute("data-density", "compact");
  await expect(page.getByRole("heading", { name: "成本评估模型参数" })).toBeVisible();
  await expect(page.locator('input[type="number"]').first()).toBeVisible();
  await expect(page.getByRole("button", { name: /模型筛选/ })).toBeVisible();

  await page.goto("/admin");
  await expect(page.getByTestId("admin-workspace")).toHaveAttribute("data-density", "compact");
  await expect(page.getByRole("link", { name: /方案定价管理/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "定价表" })).toBeVisible();
});

test("compact density tightens admin tables and drawers", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/admin");

  const firstHeader = page.locator("table th").first();
  await expect(firstHeader).toBeVisible();
  const comfortablePadding = await firstHeader.evaluate((cell) => getComputedStyle(cell).paddingTop);

  await page.getByRole("button", { name: /紧凑模式/ }).click();
  await expect(page.getByTestId("admin-workspace")).toHaveAttribute("data-density", "compact");
  const compactPadding = await firstHeader.evaluate((cell) => getComputedStyle(cell).paddingTop);
  expect(Number.parseFloat(compactPadding)).toBeLessThan(Number.parseFloat(comfortablePadding));

  const bodyRows = page.locator("tbody tr");
  if (await bodyRows.count()) {
    const rowHeight = await bodyRows.first().evaluate((row) => row.getBoundingClientRect().height);
    expect(rowHeight).toBeLessThan(70);
  }

  await page.getByRole("button", { name: /查看定价来源/ }).click();
  const sourceDialog = page.getByRole("dialog").filter({ hasText: "厂商与定价" });
  await expect(sourceDialog.getByText("厂商与定价")).toBeVisible();
  await page.getByRole("tab", { name: /自定义模型/ }).click();
  await expect(sourceDialog.getByRole("button", { name: /新增方案/ })).toBeVisible();
});

test("admin density toggle is icon-only and does not compress the sidebar title", async ({ page }) => {
  await page.goto("/admin");

  const title = page.getByRole("heading", { name: "AI Eval Hub" });
  const titleBox = await title.boundingBox();
  expect(titleBox?.height).toBeLessThan(40);

  const toggle = page.getByTestId("admin-workspace").getByRole("button", { name: /紧凑模式/ });
  const toggleBox = await toggle.boundingBox();
  expect(toggleBox?.width).toBeLessThanOrEqual(42);
  await expect(toggle.getByText(/紧凑模式|舒适模式|紧凑|舒适/)).toBeHidden();

  await toggle.hover();
  await expect(page.getByRole("tooltip")).toContainText("切换紧凑模式");
});

test("compact admin navigation labels stay on one line", async ({ page }) => {
  await page.addInitScript(() => window.localStorage.setItem("ai-eval-hub-density", "compact"));
  await page.goto("/admin");

  for (const label of ["方案定价管理", "价格审批", "抓取日志"]) {
    const navLabel = page.getByTestId("admin-workspace").getByText(label, { exact: true });
    const box = await navLabel.boundingBox();
    expect(box?.height).toBeLessThan(24);
  }

  await expect(page.locator(".admin-nav-meta").first()).toBeHidden();
});
