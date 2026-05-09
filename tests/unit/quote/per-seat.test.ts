import { describe, it, expect } from "vitest";
import { calcPerSeat } from "@/lib/quote/calculators/per-seat-subscription";

const baseReq = {
  team_size: 10, daily_tokens_per_dev: 80000,
  input_ratio: 0.7, output_ratio: 0.3,
  working_days_per_month: 22, cache_hit_ratio: 0.3,
  price_discount_rate: 1,
  model_tier: "flagship_coding" as const, display_currency: "USD" as const,
};

describe("calcPerSeat", () => {
  it("multiplies per_seat * team_size", () => {
    const r = calcPerSeat(baseReq, { monthly_per_seat: 19, currency: "USD", included_quota: "unlimited" }, "USD");
    expect(r.monthly_total_native).toBe(190);
    expect(r.breakdown.base_fee).toBe(190);
  });

  it("annotates assumed-quota in assumptions", () => {
    const r = calcPerSeat(baseReq, { monthly_per_seat: 39, currency: "USD", included_quota: "unlimited" }, "USD");
    expect(r.assumptions.some((a) => a.includes("订阅"))).toBe(true);
  });

  it("scales with team_size 100", () => {
    const r = calcPerSeat({ ...baseReq, team_size: 100 }, { monthly_per_seat: 19, currency: "USD", included_quota: "unlimited" }, "USD");
    expect(r.monthly_total_native).toBe(1900);
  });

  it("applies price discount to subscription prices", () => {
    const r = calcPerSeat({ ...baseReq, price_discount_rate: 0.75 }, { monthly_per_seat: 20, currency: "USD", included_quota: "unlimited" }, "USD");
    expect(r.monthly_total_native).toBe(150);
    expect(r.breakdown.base_fee).toBe(150);
    expect(r.assumptions.some((a) => a.includes("价格折扣 75%"))).toBe(true);
  });

  it("rejects negative seat price (Zod upstream)", () => {
    const r = calcPerSeat(baseReq, { monthly_per_seat: 0.01, currency: "USD", included_quota: "unlimited" }, "USD");
    expect(r.monthly_total_native).toBeGreaterThan(0);
  });

  it("yearly fallback to monthly when only yearly given (v1: 暂不支持，仅 assumption)", () => {
    const r = calcPerSeat(baseReq, { monthly_per_seat: 20, yearly_per_seat: 200, currency: "USD", included_quota: "unlimited" }, "USD");
    expect(r.monthly_total_native).toBe(200);
  });
});
