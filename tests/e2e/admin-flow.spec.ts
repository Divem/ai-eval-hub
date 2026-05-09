import { test, expect } from "@playwright/test";

test("admin staging list renders", async ({ page }) => {
  await page.goto("/admin/staging");
  await expect(page.getByRole("heading", { name: /待审批价格变动/ })).toBeVisible();
  // Table headers should be present regardless of data
  await expect(page.getByRole("columnheader", { name: "Vendor" })).toBeVisible();
  await expect(page.getByRole("columnheader", { name: "Product / Plan" })).toBeVisible();
});

test("admin pricing management renders", async ({ page }) => {
  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "定价表" })).toBeVisible();
  await expect(page.getByRole("button", { name: /新增方案/ }).first()).toBeVisible();
  await page.getByRole("button", { name: /查看定价来源/ }).click();
  const sourceDialog = page.getByRole("dialog").filter({ hasText: "厂商与定价" });
  await expect(sourceDialog.getByText("厂商与定价")).toBeVisible();
  await expect(page.getByRole("tab", { name: /官方定价来源/ })).toBeVisible();
  const box = await sourceDialog.boundingBox();
  const viewport = page.viewportSize();
  expect(Math.round((box?.x ?? 0) + (box?.width ?? 0))).toBe(viewport?.width);
  await page.getByRole("tab", { name: /自定义模型/ }).click();
  await expect(sourceDialog.getByText("自定义模型与手工报价")).toBeVisible();
  await expect(sourceDialog.getByRole("button", { name: /新增方案/ })).toBeVisible();
});

test("admin pricing add plan drawer renders structured form", async ({ page }) => {
  await page.goto("/admin");
  await page.getByRole("button", { name: /新增方案/ }).first().click();
  const drawer = page.getByRole("dialog").filter({ hasText: "录入新报价方案" });
  await expect(drawer.getByText("录入新报价方案")).toBeVisible();
  await expect(drawer.getByText("AI 辅助录入")).toBeVisible();
  await expect(drawer.getByText("Token 计费")).toBeVisible();
  await expect(drawer.getByPlaceholder("如：Claude Sonnet 4.5 · API")).toBeVisible();
});

test("admin staging detail page returns 404 for unknown plan", async ({ page }) => {
  const res = await page.goto("/admin/staging/00000000-0000-0000-0000-000000000000");
  expect(res?.status()).toBe(404);
});

test("admin manual entry page renders", async ({ page }) => {
  await page.goto("/admin/manual");
  await expect(page.getByRole("heading", { name: /手动录入/ })).toBeVisible();
});
