import { test, expect } from "@playwright/test";

test("calculator works on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto("/calculator");
  await expect(page.getByRole("heading", { name: "成本评估模型参数" })).toBeVisible();
  await page.locator('input[type="number"]').first().fill("30");
  await expect(page).toHaveURL(/team_size=30/);
});
