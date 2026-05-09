import { describe, expect, it, vi } from "vitest";
import { DELETE, PATCH } from "@/app/api/admin/pricing-plans/[id]/route";

const mocks = vi.hoisted(() => ({
  updatePricingPlan: vi.fn(),
  deletePricingPlan: vi.fn(),
  insertPricePoint: vi.fn(),
}));

vi.mock("@/lib/db/queries/pricing-plans", () => ({
  updatePricingPlan: mocks.updatePricingPlan,
  deletePricingPlan: mocks.deletePricingPlan,
}));

vi.mock("@/lib/db/queries/price-points", () => ({
  insertPricePoint: mocks.insertPricePoint,
}));

describe("/api/admin/pricing-plans/[id]", () => {
  it("updates editable pricing plan fields", async () => {
    mocks.updatePricingPlan.mockResolvedValueOnce({ id: "plan-1" });
    const req = new Request("http://localhost/api/admin/pricing-plans/plan-1", {
      method: "PATCH",
      body: JSON.stringify({
        name: "Claude Sonnet 4.5",
        slug: "claude-sonnet-4-5",
        billing_model: "per_token",
        pricing_jsonb: {
          billing_model: "per_token",
          data: { models: [{ model: "claude-sonnet-4-5", input: 3, output: 15, unit: "USD/1M tokens" }] },
        },
        currency: "USD",
        source_url: "https://example.com/pricing",
        notes: "official",
      }),
    });

    const res = await PATCH(req as never, { params: Promise.resolve({ id: "plan-1" }) });

    expect(res.status).toBe(200);
    expect(mocks.updatePricingPlan).toHaveBeenCalledWith("plan-1", expect.objectContaining({
      name: "Claude Sonnet 4.5",
      billingModel: "per_token",
      currency: "USD",
    }));
    expect(mocks.insertPricePoint).toHaveBeenCalledWith(expect.objectContaining({
      pricingPlanId: "plan-1",
    }));
  });

  it("deletes a pricing plan", async () => {
    mocks.deletePricingPlan.mockResolvedValueOnce({ id: "plan-1" });
    const req = new Request("http://localhost/api/admin/pricing-plans/plan-1", { method: "DELETE" });

    const res = await DELETE(req as never, { params: Promise.resolve({ id: "plan-1" }) });

    expect(res.status).toBe(200);
    expect(mocks.deletePricingPlan).toHaveBeenCalledWith("plan-1");
  });
});
