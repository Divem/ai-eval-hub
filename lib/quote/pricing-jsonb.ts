import type { pricingPlans } from "@/lib/db/schema";

export type BillingModel = typeof pricingPlans.$inferSelect.billingModel;

type WrappedPricingJsonb = {
  billing_model?: string;
  currency?: string;
  data?: unknown;
};

export function unwrapPricingData(jsonb: unknown, billingModel: BillingModel): unknown {
  const value = jsonb as WrappedPricingJsonb;
  if (value?.billing_model === billingModel && value.data != null) {
    return value.data;
  }
  return jsonb;
}

export function wrapPricingJsonb(jsonb: unknown, billingModel: BillingModel, currency: string) {
  const value = jsonb as WrappedPricingJsonb;
  if (value?.billing_model === billingModel && value.data != null) {
    return {
      ...value,
      currency: value.currency ?? currency,
    };
  }
  return {
    billing_model: billingModel,
    currency,
    data: jsonb,
  };
}

export function getPricingCurrency(jsonb: unknown, fallback: string): string {
  const value = jsonb as WrappedPricingJsonb;
  const nested = value?.data as { currency?: string } | undefined;
  return value?.currency ?? nested?.currency ?? fallback;
}
