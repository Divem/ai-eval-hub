import { describe, expect, it } from "vitest";
import { getPricingCurrency, unwrapPricingData, wrapPricingJsonb } from "@/lib/quote/pricing-jsonb";

describe("pricing JSONB normalization", () => {
  it("unwraps scraper/admin wrapped pricing JSONB for calculators", () => {
    const wrapped = {
      billing_model: "per_token",
      currency: "USD",
      data: {
        models: [{ model: "gpt-5", input: 12, output: 48, unit: "USD/1M tokens" }],
      },
    };

    expect(unwrapPricingData(wrapped, "per_token")).toEqual(wrapped.data);
  });

  it("keeps legacy raw calculator data unchanged", () => {
    const raw = {
      models: [{ model: "deepseek-v3", input: 1, output: 1, unit: "CNY/1M tokens" }],
    };

    expect(unwrapPricingData(raw, "per_token")).toBe(raw);
  });

  it("wraps raw manual JSONB with billing model and currency", () => {
    const raw = { monthly_per_seat: 30, currency: "USD", included_quota: "unlimited" };

    expect(wrapPricingJsonb(raw, "per_seat_subscription", "USD")).toEqual({
      billing_model: "per_seat_subscription",
      currency: "USD",
      data: raw,
    });
  });

  it("reads currency from wrapped, raw, and fallback values", () => {
    expect(getPricingCurrency({ currency: "CNY", data: {} }, "USD")).toBe("CNY");
    expect(getPricingCurrency({ data: { currency: "USD" } }, "CNY")).toBe("USD");
    expect(getPricingCurrency({}, "CNY")).toBe("CNY");
  });
});
