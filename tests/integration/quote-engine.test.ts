import { describe, it, expect, vi } from "vitest";
import { runQuote } from "@/lib/quote/engine";

vi.mock("@/lib/db/queries/pricing-plans", () => ({
  listCurrentPlans: vi.fn(async () => []),
}));

vi.mock("@/lib/db/queries/price-points", () => ({
  getLatestPoint: vi.fn(async () => null),
}));

vi.mock("@/lib/quote/fx", () => ({
  getLatestFxRates: vi.fn(async () => ({ rates: { USD: 1, CNY: 7.22 }, date: "2026-05-07" })),
  convertCurrency: vi.fn((amount: number, from: string, to: string, rates: Record<string, number>) =>
    Math.round((amount * (rates[to] || 1) / (rates[from] || 1)) * 100) / 100
  ),
}));

describe("runQuote (integration)", () => {
  it("returns empty array when no plans", async () => {
    const r = await runQuote({
      team_size: 10, daily_tokens_per_dev: 80000,
      input_ratio: 0.7, output_ratio: 0.3,
      working_days_per_month: 22, cache_hit_ratio: 0.3,
      price_discount_rate: 1,
      model_tier: "flagship_coding", display_currency: "CNY",
    });
    expect(Array.isArray(r)).toBe(true);
    expect(r.length).toBe(0);
  });
});
