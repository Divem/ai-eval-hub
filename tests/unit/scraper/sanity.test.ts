import { describe, it, expect } from "vitest";
import { sanityCheck } from "@/lib/scraper/sanity";

describe("sanityCheck per_token", () => {
  const prev = { billing_model: "per_token", data: { models: [{ model: "x", input: 25, output: 75, unit: "USD/1M tokens" }] } };

  it("rejects negative price", () => {
    const cur = { billing_model: "per_token", data: { models: [{ model: "x", input: -1, output: 75, unit: "USD/1M tokens" }] } };
    expect(sanityCheck(cur as never, prev as never).ok).toBe(false);
  });

  it("rejects 100x spike", () => {
    const cur = { billing_model: "per_token", data: { models: [{ model: "x", input: 2500, output: 75, unit: "USD/1M tokens" }] } };
    expect(sanityCheck(cur as never, prev as never).ok).toBe(false);
  });

  it("accepts normal change", () => {
    const cur = { billing_model: "per_token", data: { models: [{ model: "x", input: 22, output: 66, unit: "USD/1M tokens" }] } };
    expect(sanityCheck(cur as never, prev as never).ok).toBe(true);
  });

  it("accepts official free token models", () => {
    const cur = { billing_model: "per_token", data: { models: [{ model: "hunyuan-lite", input: 0, output: 0, unit: "CNY/1M tokens" }] } };
    expect(sanityCheck(cur as never, null).ok).toBe(true);
  });

  it("rejects per_seat > $10000", () => {
    const cur = { billing_model: "per_seat_subscription", data: { monthly_per_seat: 12000, currency: "USD", included_quota: "x" } };
    expect(sanityCheck(cur as never, null).ok).toBe(false);
  });
});
