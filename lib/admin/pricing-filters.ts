const billingModels = ["per_token", "per_seat_subscription", "coding_plan_quota", "hybrid"] as const;

export type AdminPricingFilters = {
  vendor?: string;
  billingModel?: typeof billingModels[number];
};

export function parseAdminPricingFilters(searchParams: Record<string, string | string[] | undefined>): AdminPricingFilters {
  const vendor = singleValue(searchParams.vendor)?.trim() || undefined;
  const billingModel = singleValue(searchParams.billing_model);

  return {
    vendor,
    billingModel: isBillingModel(billingModel) ? billingModel : undefined,
  };
}

function singleValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function isBillingModel(value: string | undefined): value is AdminPricingFilters["billingModel"] {
  return billingModels.includes(value as never);
}
