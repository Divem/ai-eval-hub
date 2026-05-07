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
});

describe("QuoteRequest", () => {
  it("applies defaults", () => {
    const r = QuoteRequest.parse({ team_size: 10, daily_tokens_per_dev: 80000 });
    expect(r.input_ratio).toBe(0.7);
    expect(r.working_days_per_month).toBe(22);
    expect(r.cache_hit_ratio).toBe(0.3);
  });
  it("rejects team_size 0", () => {
    expect(QuoteRequest.safeParse({ team_size: 0, daily_tokens_per_dev: 80000 }).success).toBe(false);
  });
});
