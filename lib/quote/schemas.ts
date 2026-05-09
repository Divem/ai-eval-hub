import { z } from "zod";

export const PerTokenSchema = z.object({
  models: z.array(z.object({
    model: z.string(),
    input: z.number().nonnegative(),
    output: z.number().nonnegative(),
    cache_read: z.number().nonnegative().optional(),
    cache_write: z.number().nonnegative().optional(),
    unit: z.literal("USD/1M tokens").or(z.literal("CNY/1M tokens")),
  })).min(1),
});

export const PerSeatSchema = z.object({
  monthly_per_seat: z.number().positive(),
  yearly_per_seat: z.number().positive().optional(),
  currency: z.string().length(3),
  included_quota: z.string().or(z.number()),
});

export const CodingPlanQuotaSchema = z.object({
  monthly_price: z.number().positive(),
  included_tokens: z.number().int().positive(),
  overage_per_million: z.number().nonnegative(),
  currency: z.string().length(3),
  seats_per_plan: z.number().int().positive().default(1),
});

export const HybridSchema = z.object({
  base: z.record(z.unknown()),
  overflow: z.record(z.unknown()),
});

export const PricingJsonbSchema = z.discriminatedUnion("billing_model", [
  z.object({ billing_model: z.literal("per_token"), data: PerTokenSchema }),
  z.object({ billing_model: z.literal("per_seat_subscription"), data: PerSeatSchema }),
  z.object({ billing_model: z.literal("coding_plan_quota"), data: CodingPlanQuotaSchema }),
  z.object({ billing_model: z.literal("hybrid"), data: HybridSchema }),
]);

export const QuoteRequest = z.object({
  team_size: z.number().int().min(1).max(10000),
  daily_tokens_per_dev: z.number().int().min(1000).max(10_000_000),
  input_ratio: z.number().min(0).max(1).default(0.7),
  output_ratio: z.number().min(0).max(1).default(0.3),
  working_days_per_month: z.number().int().min(1).max(31).default(22),
  cache_hit_ratio: z.number().min(0).max(1).default(0.3),
  price_discount_rate: z.number().min(0).max(1).default(1),
  model_tier: z.enum(["lightweight", "midrange", "flagship_coding"]).default("flagship_coding"),
  display_currency: z.enum(["USD", "CNY"]).default("CNY"),
});

export const QuoteResult = z.object({
  pricing_plan_id: z.string().uuid(),
  vendor: z.object({ slug: z.string(), name_zh: z.string(), name_en: z.string(), category: z.string() }),
  product: z.object({ slug: z.string(), name: z.string(), type: z.string() }),
  plan: z.object({ slug: z.string(), name: z.string(), billing_model: z.string() }),
  monthly_total_native: z.number(),
  monthly_total_display: z.number(),
  model_name: z.string().optional(),
  unit_price_native: z.number().optional(),
  unit_price_display: z.number().optional(),
  unit_price_summary: z.string().optional(),
  native_currency: z.string(),
  fx_rate_used: z.number().optional(),
  fx_rate_date: z.string().optional(),
  breakdown: z.record(z.number()),
  assumptions: z.array(z.string()),
  confidence: z.enum(["high", "medium", "low"]),
  data_freshness_days: z.number(),
  source_url: z.string().nullable(),
});

export type QuoteRequestT = z.infer<typeof QuoteRequest>;
export type QuoteResultT = z.infer<typeof QuoteResult>;
export type PerTokenT = z.infer<typeof PerTokenSchema>;
export type PerSeatT = z.infer<typeof PerSeatSchema>;
export type CodingPlanQuotaT = z.infer<typeof CodingPlanQuotaSchema>;
