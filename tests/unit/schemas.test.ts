import { describe, it, expect } from "vitest";
import { PerTokenSchema, PerSeatSchema, QuoteRequest } from "@/lib/quote/schemas";

describe("PerTokenSchema", () => {
  it("accepts valid", () => {
    expect(PerTokenSchema.safeParse({
      models: [{ model: "claude-opus-4.7", input: 25, output: 75, unit: "USD/1M tokens" }]
    }).success).toBe(true);
  });
  it("rejects negative price", () => {
    expect(PerTokenSchema.safeParse({
      models: [{ model: "x", input: -1, output: 75, unit: "USD/1M tokens" }]
    }).success).toBe(false);
  });
  it("accepts free token models", () => {
    expect(PerTokenSchema.safeParse({
      models: [{ model: "hunyuan-lite", input: 0, output: 0, unit: "CNY/1M tokens" }]
    }).success).toBe(true);
  });
});

describe("QuoteRequest", () => {
  it("applies defaults", () => {
    const r = QuoteRequest.parse({ team_size: 10, daily_tokens_per_dev: 80000 });
    expect(r.input_ratio).toBe(0.7);
    expect(r.working_days_per_month).toBe(22);
    expect(r.cache_hit_ratio).toBe(0.3);
    expect(r.price_discount_rate).toBe(1);
  });
  it("rejects team_size 0", () => {
    expect(QuoteRequest.safeParse({ team_size: 0, daily_tokens_per_dev: 80000 }).success).toBe(false);
  });
  it("rejects invalid price discount", () => {
    expect(QuoteRequest.safeParse({
      team_size: 10,
      daily_tokens_per_dev: 80000,
      price_discount_rate: 1.1,
    }).success).toBe(false);
  });
});
