import { describe, it, expect } from "vitest";
import { calcHybrid } from "@/lib/quote/calculators/hybrid";

const baseReq = {
  team_size: 10, daily_tokens_per_dev: 80000,
  input_ratio: 0.7, output_ratio: 0.3,
  working_days_per_month: 22, cache_hit_ratio: 0.3,
  price_discount_rate: 1,
  model_tier: "flagship_coding" as const, display_currency: "USD" as const,
};

describe("calcHybrid", () => {
  it("dispatches cursor-fast-slow", () => {
    const data = {
      base: { monthly_per_seat: 20, fast_requests_included: 500 },
      overflow: { slow_unlimited: true, fast_overage_per_request: 0.04 },
    };
    const r = calcHybrid(baseReq, data, "cursor-fast-slow", "USD");
    expect(r.monthly_total_native).toBeGreaterThan(0);
    expect(r.assumptions.length).toBeGreaterThan(0);
  });

  it("falls back to base monthly when strategy unknown", () => {
    const data = { base: { monthly_per_seat: 10 }, overflow: {} };
    const r = calcHybrid(baseReq, data, "unknown-strategy", "USD");
    expect(r.confidence_hint).toBe("low");
  });
});
