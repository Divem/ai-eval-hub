import { test, expect } from "@playwright/test";

test("admin staging list renders", async ({ page }) => {
  await page.goto("/admin/staging");
  await expect(page.getByRole("heading", { name: /待审批价格变动/ })).toBeVisible();
  // Table headers should be present regardless of data
  await expect(page.getByRole("columnheader", { name: "Vendor" })).toBeVisible();
  await expect(page.getByRole("columnheader", { name: "Product / Plan" })).toBeVisible();
});

test("admin staging detail page returns 404 for unknown plan", async ({ page }) => {
  const res = await page.goto("/admin/staging/00000000-0000-0000-0000-000000000000");
  expect(res?.status()).toBe(404);
});

test("admin manual entry page renders", async ({ page }) => {
  await page.goto("/admin/manual");
  await expect(page.getByRole("heading", { name: /手动录入/ })).toBeVisible();
});
