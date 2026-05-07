import { describe, it, expect, vi } from "vitest";
import { POST } from "@/app/api/quote/route";

vi.mock("@/lib/quote/engine", () => ({
  runQuote: vi.fn(async () => [
    {
      pricing_plan_id: "1",
      vendor: { slug: "test", name_zh: "测试", name_en: "Test", category: "overseas_model" },
      product: { slug: "api", name: "API", type: "model_api" },
      plan: { slug: "pro", name: "Pro", billing_model: "per_token" },
      monthly_total_native: 100,
      monthly_total_display: 100,
      native_currency: "USD",
      fx_rate_used: 1,
      fx_rate_date: "2026-05-07",
      breakdown: {},
      assumptions: [],
      confidence: "high" as const,
      data_freshness_days: 0,
      source_url: null,
    },
  ]),
}));

vi.mock("@/lib/db/client", () => ({
  db: { insert: () => ({ values: () => ({ catch: () => {} }) }) },
}));

describe("POST /api/quote", () => {
  it("returns results for valid input", async () => {
    const req = new Request("http://localhost/api/quote", {
      method: "POST",
      body: JSON.stringify({ team_size: 10, daily_tokens_per_dev: 80000 }),
    });
    const res = await POST(req as any);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.results).toBeDefined();
  });

  it("400 on invalid input", async () => {
    const req = new Request("http://localhost/api/quote", {
      method: "POST",
      body: JSON.stringify({ team_size: -1, daily_tokens_per_dev: 80000 }),
    });
    const res = await POST(req as any);
    expect(res.status).toBe(400);
  });
});
