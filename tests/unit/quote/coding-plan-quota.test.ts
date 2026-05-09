import { describe, it, expect } from "vitest";
import { calcCodingPlanQuota } from "@/lib/quote/calculators/coding-plan-quota";

const baseReq = {
  team_size: 10, daily_tokens_per_dev: 80000,
  input_ratio: 0.7, output_ratio: 0.3,
  working_days_per_month: 22, cache_hit_ratio: 0.3,
  price_discount_rate: 1,
  model_tier: "flagship_coding" as const, display_currency: "USD" as const,
};

describe("calcCodingPlanQuota", () => {
  it("uses base only when within quota", () => {
    const r = calcCodingPlanQuota(baseReq, {
      monthly_price: 200, included_tokens: 100_000_000,
      overage_per_million: 5, currency: "USD", seats_per_plan: 10,
    }, "USD");
    expect(r.breakdown.base_fee).toBe(200);
    expect(r.breakdown.overage_fee).toBe(0);
    expect(r.monthly_total_native).toBe(200);
  });

  it("adds overage when exceeds quota", () => {
    const r = calcCodingPlanQuota(baseReq, {
      monthly_price: 100, included_tokens: 10_000_000,
      overage_per_million: 5, currency: "USD", seats_per_plan: 10,
    }, "USD");
    expect(r.breakdown.base_fee).toBe(100);
    expect(r.breakdown.overage_fee).toBeCloseTo(38, 1);
    expect(r.monthly_total_native).toBeCloseTo(138, 1);
  });

  it("buys multiple plans for large teams", () => {
    const r = calcCodingPlanQuota({ ...baseReq, team_size: 25 }, {
      monthly_price: 100, included_tokens: 100_000_000,
      overage_per_million: 5, currency: "USD", seats_per_plan: 10,
    }, "USD");
    expect(r.breakdown.base_fee).toBe(300);
  });

  it("applies price discount to base and overage prices", () => {
    const r = calcCodingPlanQuota({ ...baseReq, price_discount_rate: 0.5 }, {
      monthly_price: 100, included_tokens: 10_000_000,
      overage_per_million: 5, currency: "USD", seats_per_plan: 10,
    }, "USD");
    expect(r.breakdown.base_fee).toBe(50);
    expect(r.breakdown.overage_fee).toBeCloseTo(19, 1);
    expect(r.monthly_total_native).toBeCloseTo(69, 1);
    expect(r.assumptions.some((a) => a.includes("价格折扣 50%"))).toBe(true);
  });

  it("seats_per_plan default 1", () => {
    const r = calcCodingPlanQuota({ ...baseReq, team_size: 3 }, {
      monthly_price: 50, included_tokens: 1_000_000_000,
      overage_per_million: 5, currency: "USD", seats_per_plan: 1,
    }, "USD");
    expect(r.breakdown.base_fee).toBe(150);
  });

  it("overage 0 if exactly at quota", () => {
    const r = calcCodingPlanQuota(baseReq, {
      monthly_price: 100, included_tokens: 17_600_000,
      overage_per_million: 5, currency: "USD", seats_per_plan: 10,
    }, "USD");
    expect(r.breakdown.overage_fee).toBe(0);
  });
});
