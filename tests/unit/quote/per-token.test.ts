import { describe, it, expect } from "vitest";
import { calcPerToken } from "@/lib/quote/calculators/per-token";

const baseReq = {
  team_size: 10, daily_tokens_per_dev: 80000,
  input_ratio: 0.7, output_ratio: 0.3,
  working_days_per_month: 22, cache_hit_ratio: 0.3,
  price_discount_rate: 1,
  model_tier: "flagship_coding" as const, display_currency: "USD" as const,
};

const opus = {
  models: [{ model: "claude-opus-4.7", input: 25, output: 75, cache_read: 2.5, cache_write: 31.25, unit: "USD/1M tokens" as const }],
};

describe("calcPerToken", () => {
  it("computes total = in + out + cache for 10 ppl × 80K daily", () => {
    const r = calcPerToken(baseReq, opus, "USD");
    // tokens_in  = 10 * 80000 * 0.7 * 22 * 0.7 = 8,624,000  → /1M * 25 = 215.6
    // tokens_out = 10 * 80000 * 0.3 * 22       = 5,280,000  → /1M * 75 = 396
    // cache_in   = 10 * 80000 * 0.7 * 22 * 0.3 = 3,696,000  → /1M * 2.5 = 9.24
    expect(r.monthly_total_native).toBeCloseTo(215.6 + 396 + 9.24, 1);
    expect(r.breakdown.input_cost).toBeCloseTo(215.6, 1);
    expect(r.breakdown.output_cost).toBeCloseTo(396, 1);
    expect(r.breakdown.cache_read_cost).toBeCloseTo(9.24, 1);
    expect(r.model_name).toBe("claude-opus-4.7");
    expect(r.unit_price_native).toBeCloseTo(25 * 0.7 * 0.7 + 75 * 0.3 + 2.5 * 0.7 * 0.3, 2);
    expect(r.unit_price_summary).toBe("$25 / $75 per 1M");
  });

  it("scales linearly with team_size", () => {
    const r1 = calcPerToken({ ...baseReq, team_size: 1 }, opus, "USD");
    const r10 = calcPerToken({ ...baseReq, team_size: 10 }, opus, "USD");
    expect(r10.monthly_total_native).toBeCloseTo(r1.monthly_total_native * 10, 1);
  });

  it("applies price discount to standard token prices", () => {
    const r = calcPerToken({ ...baseReq, price_discount_rate: 0.8 }, opus, "USD");
    expect(r.monthly_total_native).toBeCloseTo((215.6 + 396 + 9.24) * 0.8, 1);
    expect(r.breakdown.input_cost).toBeCloseTo(215.6 * 0.8, 1);
    expect(r.breakdown.output_cost).toBeCloseTo(396 * 0.8, 1);
    expect(r.breakdown.cache_read_cost).toBeCloseTo(9.24 * 0.8, 1);
    expect(r.unit_price_native).toBeCloseTo((25 * 0.7 * 0.7 + 75 * 0.3 + 2.5 * 0.7 * 0.3) * 0.8, 2);
    expect(r.unit_price_summary).toBe("$20 / $60 per 1M");
    expect(r.assumptions.some((a) => a.includes("价格折扣 80%"))).toBe(true);
  });

  it("zero cache_hit means no cache discount", () => {
    const r = calcPerToken({ ...baseReq, cache_hit_ratio: 0 }, opus, "USD");
    expect(r.breakdown.cache_read_cost).toBe(0);
  });

  it("picks flagship model when multiple", () => {
    const multi = {
      models: [
        { model: "lite", input: 1, output: 1, unit: "USD/1M tokens" as const },
        { model: "claude-opus-4.7", input: 25, output: 75, unit: "USD/1M tokens" as const },
      ],
    };
    const r = calcPerToken(baseReq, multi, "USD");
    // 旗舰档应选 opus
    expect(r.assumptions.some((a) => a.includes("claude-opus-4.7"))).toBe(true);
  });

  it("falls back if no model has cache pricing", () => {
    const noCache = { models: [{ model: "x", input: 10, output: 30, unit: "USD/1M tokens" as const }] };
    const r = calcPerToken(baseReq, noCache, "USD");
    // 没有 cache_read 字段时，cache 走 input 价
    expect(r.breakdown.cache_read_cost).toBeGreaterThan(0);
  });
});
