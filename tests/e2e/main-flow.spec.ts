import { test, expect } from "@playwright/test";

test("landing → calculator → results flow", async ({ page }) => {
  // 1. Landing page
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /AI Coding 工具采购成本一目了然/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /开始估算/ })).toBeVisible();

  // 2. Navigate to calculator
  await page.getByRole("link", { name: /开始估算/ }).first().click();
  await expect(page).toHaveURL(/\/calculator/);
  await expect(page.getByRole("heading", { name: "AI Eval Hub" })).toBeVisible();

  // 3. Modify inputs
  const teamInput = page.locator('input[type="number"]').nth(0);
  const tokenInput = page.locator('input[type="number"]').nth(1);
  await teamInput.fill("30");
  await tokenInput.fill("200000");
  await expect(page).toHaveURL(/team_size=30/);
  await expect(page).toHaveURL(/daily_tokens=200000/);

  // 4. Wait for results area to settle (header always renders)
  await expect(page.getByRole("columnheader", { name: /厂商/ })).toBeVisible();
  await expect(page.getByRole("columnheader", { name: /月度成本/ })).toBeVisible();

  // 5. Sort by monthly cost (click header)
  const costHeader = page.getByRole("columnheader", { name: /月度成本/ });
  await costHeader.click();
  await page.waitForTimeout(500);

  // 6. Copy link button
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
