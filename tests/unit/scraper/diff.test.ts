import { describe, it, expect } from "vitest";
import { diffPricing, maxPctChange } from "@/lib/scraper/diff";

describe("diffPricing per_token", () => {
  it("detects price changes", () => {
    const before = { billing_model: "per_token", data: { models: [{ model: "x", input: 25, output: 75, unit: "USD/1M tokens" }] } };
    const after = { billing_model: "per_token", data: { models: [{ model: "x", input: 22, output: 66, unit: "USD/1M tokens" }] } };
    const d = diffPricing(before as never, after as never);
    expect(d.changes.length).toBe(2);
    expect(d.changes[0].pct).toBeCloseTo(-12, 0);
  });

  it("flags new model", () => {
    const before = { billing_model: "per_token", data: { models: [{ model: "x", input: 1, output: 1, unit: "USD/1M tokens" }] } };
    const after = { billing_model: "per_token", data: { models: [
      { model: "x", input: 1, output: 1, unit: "USD/1M tokens" },
      { model: "y", input: 5, output: 5, unit: "USD/1M tokens" },
    ] } };
    const d = diffPricing(before as never, after as never);
    expect(d.added.includes("y")).toBe(true);
  });

  it("returns empty diff when identical", () => {
    const same = { billing_model: "per_token", data: { models: [{ model: "x", input: 1, output: 1, unit: "USD/1M tokens" }] } };
    const d = diffPricing(same as never, same as never);
    expect(d.changes.length).toBe(0);
    expect(d.added.length).toBe(0);
    expect(d.removed.length).toBe(0);
  });
});

describe("maxPctChange", () => {
  it("returns max abs pct", () => {
    expect(maxPctChange({
      changes: [{ field: "input", old: 10, new: 9, pct: -10 }, { field: "output", old: 100, new: 120, pct: 20 }],
      added: [], removed: [],
    })).toBe(20);
  });
  it("returns Infinity for added/removed", () => {
    expect(maxPctChange({ changes: [], added: ["x"], removed: [] })).toBe(Infinity);
  });
});
