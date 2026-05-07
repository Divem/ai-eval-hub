import { describe, it, expect } from "vitest";
import { convertCurrency } from "@/lib/quote/fx";

describe("convertCurrency", () => {
  it("identity when same currency", () => {
    expect(convertCurrency(100, "USD", "USD", { USD: 1, CNY: 7.22 })).toBe(100);
  });
  it("USD → CNY using rate", () => {
    expect(convertCurrency(100, "USD", "CNY", { USD: 1, CNY: 7.22 })).toBeCloseTo(722, 2);
  });
  it("CNY → USD inverse", () => {
    expect(convertCurrency(722, "CNY", "USD", { USD: 1, CNY: 7.22 })).toBeCloseTo(100, 2);
  });
  it("returns NaN for missing rate", () => {
    expect(convertCurrency(100, "EUR", "USD", { USD: 1 })).toBeNaN();
  });
});
