import { test, expect } from "@playwright/test";

test("root opens the calculator ledger", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/calculator/);
  await expect(page.getByRole("heading", { name: "成本评估模型参数" })).toBeVisible();
});
