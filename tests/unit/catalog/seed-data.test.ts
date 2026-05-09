import { describe, expect, it } from "vitest";
import { INITIAL_FX_RATE, PRICING_PLAN_SEED, PRODUCT_SEED, VENDOR_SEED } from "@/lib/catalog/seed-data";
import { PricingJsonbSchema } from "@/lib/quote/schemas";

describe("catalog seed data", () => {
  it("covers exactly the 16 v1 vendors", () => {
    expect(VENDOR_SEED).toHaveLength(16);
    expect(new Set(VENDOR_SEED.map((v) => v.slug)).size).toBe(16);
  });

  it("contains quoteable products and at least 26 plans", () => {
    expect(PRODUCT_SEED.length).toBeGreaterThanOrEqual(16);
    expect(PRICING_PLAN_SEED.length).toBeGreaterThanOrEqual(26);
  });

  it("references existing vendors and products", () => {
    const vendors = new Set(VENDOR_SEED.map((v) => v.slug));
    const products = new Set(PRODUCT_SEED.map((p) => `${p.vendorSlug}:${p.slug}`));

    for (const product of PRODUCT_SEED) {
      expect(vendors.has(product.vendorSlug)).toBe(true);
    }
    for (const plan of PRICING_PLAN_SEED) {
      expect(products.has(`${plan.vendorSlug}:${plan.productSlug}`)).toBe(true);
    }
  });

  it("uses valid wrapped pricing JSONB for every plan", () => {
    for (const plan of PRICING_PLAN_SEED) {
      const parsed = PricingJsonbSchema.safeParse(plan.pricingJsonb);
      expect(parsed.success, plan.slug).toBe(true);
      expect(plan.pricingJsonb.billing_model).toBe(plan.billingModel);
      expect(plan.pricingJsonb.currency).toBe(plan.currency);
    }
  });

  it("matches latest raw-source model pricing list", () => {
    expectModelPrice("anthropic", "claude-opus-4-7", "Claude Opus 4.7", 5, 25, "USD");
    expectModelPrice("anthropic", "claude-sonnet-4-6", "Claude Sonnet 4.6", 3, 15, "USD");
    expectModelPrice("openai", "gpt-5-5", "GPT-5.5", 5, 30, "USD");
    expectModelPrice("openai", "gpt-5-5-pro", "GPT-5.5-pro", 30, 180, "USD");
    expectModelPrice("openai", "gpt-5-4-mini", "GPT-5.4-mini", 0.75, 4.5, "USD");
    expectModelPrice("openai", "gpt-5-4-nano", "GPT-5.4-nano", 0.2, 1.25, "USD");
    expectModelPrice("zhipu", "glm-5-1", "GLM-5.1", 5.98, 23.98, "CNY");
    expectModelPrice("moonshot", "kimi-k2-6", "kimi-k2.6", 5.4, 25.2, "CNY");
    expectModelPrice("minimax", "minimax-m2-7", "MiniMax-M2.7", 2.16, 8.64, "CNY");
    expectModelPrice("deepseek", "deepseek-v4-pro", "DeepSeek-V4-Pro", 12.53, 25.06, "CNY");
    expectModelPrice("alibaba-bailian", "qwen3-6-max", "Qwen3.6-Max", 9, 54, "CNY");
    expectModelPrice("alibaba-bailian", "qwen3-coder-next", "Qwen3-Coder-Next", 1.01, 4.03, "CNY");
    expectModelPrice("tencent-cloud", "hy-2-think", "HY 2.0 Think", 3.96, 15.91, "CNY");
    expectModelPrice("tencent-cloud", "hunyuan-lite", "Hunyuan-lite", 0, 0, "CNY");
    expectModelPrice("volcengine", "seed-2-pro", "Seed-2.0-Pro", 3.17, 15.98, "CNY");
    expectModelPrice("volcengine", "seed-2-mini", "Seed-2.0-Mini", 0.2, 2.02, "CNY");
    expectModelPrice("volcengine", "seed-2-code", "Seed-2.0-Code", 3.17, 15.98, "CNY");
    expectSeatPrice("trae", "trae-pro", 10, "USD");
    expectSeatPrice("qoder", "qoder-pro", 20, "USD");
  });

  it("seeds USD and CNY exchange rates", () => {
    expect(INITIAL_FX_RATE.rates.USD).toBe(1);
    expect(INITIAL_FX_RATE.rates.CNY).toBeGreaterThan(1);
  });
});

function expectModelPrice(
  vendorSlug: string,
  slug: string,
  model: string,
  input: number,
  output: number,
  currency: "USD" | "CNY",
) {
  const plan = PRICING_PLAN_SEED.find((item) => item.vendorSlug === vendorSlug && item.slug === slug);
  expect(plan, `${vendorSlug}:${slug}`).toBeDefined();
  expect(plan?.billingModel).toBe("per_token");
  expect(plan?.currency).toBe(currency);
  expect(plan?.pricingJsonb.data.models).toEqual([
    expect.objectContaining({ model, input, output, unit: `${currency}/1M tokens` }),
  ]);
}

function expectSeatPrice(
  vendorSlug: string,
  slug: string,
  monthly: number,
  currency: "USD" | "CNY",
) {
  const plan = PRICING_PLAN_SEED.find((item) => item.vendorSlug === vendorSlug && item.slug === slug);
  expect(plan, `${vendorSlug}:${slug}`).toBeDefined();
  expect(plan?.billingModel).toBe("per_seat_subscription");
  expect(plan?.currency).toBe(currency);
  expect(plan?.pricingJsonb.data).toEqual(expect.objectContaining({ monthly_per_seat: monthly, currency }));
}
