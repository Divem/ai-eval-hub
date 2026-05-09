import { test, expect } from "@playwright/test";

test("calculator ledger results flow", async ({ page }) => {
  await page.route("**/api/quote", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        elapsed_ms: 12,
        results: [
          {
            pricing_plan_id: "00000000-0000-0000-0000-000000000001",
            vendor: { slug: "deepseek", name_zh: "DeepSeek", name_en: "DeepSeek", category: "domestic_model" },
            product: { slug: "deepseek-v3", name: "DeepSeek V3", type: "model_api" },
            plan: { slug: "deepseek-v3", name: "DeepSeek V3", billing_model: "per_token" },
            monthly_total_native: 120,
            monthly_total_display: 120,
            model_name: "deepseek-v3",
            unit_price_native: 1.8,
            unit_price_display: 1.8,
            unit_price_summary: "¥1 / ¥2 per 1M",
            native_currency: "CNY",
            fx_rate_used: 1,
            fx_rate_date: "2026-05-08",
            breakdown: { input_cost: 40, output_cost: 80 },
            assumptions: ["按模型 deepseek-v3 计价"],
            confidence: "high",
            data_freshness_days: 1,
            source_url: "https://example.com/deepseek",
          },
          {
            pricing_plan_id: "00000000-0000-0000-0000-000000000002",
            vendor: { slug: "openai", name_zh: "OpenAI", name_en: "OpenAI", category: "overseas_model" },
            product: { slug: "gpt-5", name: "GPT-5", type: "model_api" },
            plan: { slug: "gpt-5", name: "GPT-5 API", billing_model: "per_token" },
            monthly_total_native: 600,
            monthly_total_display: 4320,
            model_name: "gpt-5",
            unit_price_native: 54,
            unit_price_display: 388.8,
            unit_price_summary: "$30 / $180 per 1M",
            native_currency: "USD",
            fx_rate_used: 7.2,
            fx_rate_date: "2026-05-08",
            breakdown: { input_cost: 180, output_cost: 420 },
            assumptions: ["按模型 gpt-5 计价"],
            confidence: "high",
            data_freshness_days: 1,
            source_url: "https://example.com/openai",
          },
        ],
      }),
    });
  });

  await page.goto("/");
  await expect(page).toHaveURL(/\/calculator/);
  await expect(page.getByRole("heading", { name: "成本评估模型参数" })).toBeVisible();
  await expect(page.getByText(/Enterprise Cost Ledger/)).toBeVisible();

  const teamInput = page.locator('input[type="number"]').nth(0);
  const tokenInput = page.locator('input[type="number"]').nth(1);
  await teamInput.fill("30");
  await tokenInput.fill("200000");
  await expect(page).toHaveURL(/team_size=30/);
  await expect(page).toHaveURL(/daily_tokens=200000/);

  await expect(page.getByRole("columnheader", { name: /厂商/ })).toBeVisible();
  await expect(page.getByRole("columnheader", { name: /月度成本/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /模型筛选/ })).toBeVisible();
  await expect(page.getByRole("columnheader", { name: /模型单价/ })).toBeVisible();
  await expect(page.locator("tbody")).toContainText(/DeepSeek|OpenAI|智谱|Qwen|OpenRouter/i, { timeout: 15000 });

  await page.getByRole("button", { name: /模型筛选/ }).click();
  await page.getByRole("menuitemcheckbox", { name: /DeepSeek V3/ }).click();
  await expect(page).toHaveURL(/model_slugs=deepseek-v3/);
  await expect(page.locator("tbody")).toContainText(/DeepSeek/i, { timeout: 10000 });
  await expect(page.locator("tbody")).not.toContainText(/OpenAI/i);
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: /模型单价低到高/ }).click();
  await expect(page.getByRole("columnheader", { name: /模型单价/ })).toContainText("↑");

  await page.getByRole("button", { name: /Token 计费/ }).click();
  await expect(page).toHaveURL(/billing=per_token/);

  const costHeader = page.getByRole("columnheader", { name: /月度成本/ });
  await costHeader.click();
  await page.waitForTimeout(500);

  await page.getByRole("button", { name: /复制链接/ }).click();
});

test("calculator defaults and advanced params", async ({ page }) => {
  await page.goto("/calculator?team_size=5&daily_tokens=50000&currency=USD&tier=lightweight");

  // Verify URL params are reflected
  await expect(page.locator('input[type="number"]').nth(0)).toHaveValue("5");
  await expect(page.locator('input[type="number"]').nth(1)).toHaveValue("50000");

  // Verify table header renders
  await expect(page.getByRole("columnheader", { name: /厂商/ })).toBeVisible();
});
