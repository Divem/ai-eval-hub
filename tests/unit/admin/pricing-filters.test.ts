import { describe, expect, it } from "vitest";
import { parseAdminPricingFilters } from "@/lib/admin/pricing-filters";

describe("admin pricing filters", () => {
  it("parses vendor and billing model query params", () => {
    expect(parseAdminPricingFilters({ vendor: "openrouter", billing_model: "per_token" })).toEqual({
      vendor: "openrouter",
      billingModel: "per_token",
    });
  });

  it("ignores empty or invalid filters", () => {
    expect(parseAdminPricingFilters({ vendor: "", billing_model: "bogus" })).toEqual({
      vendor: undefined,
      billingModel: undefined,
    });
  });
});
