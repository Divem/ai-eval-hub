import type { PerTokenT, QuoteRequestT } from "@/lib/quote/schemas";
import { applyPriceDiscount, discountAssumption } from "./discount";

type CalcOutput = {
  monthly_total_native: number;
  breakdown: Record<string, number>;
  assumptions: string[];
  model_name: string;
  unit_price_native: number;
  unit_price_summary: string;
};

export function calcPerToken(req: QuoteRequestT, data: PerTokenT, currency: string): CalcOutput {
  const model = pickModel(data, req.model_tier);
  const N = req.team_size;
  const D = req.daily_tokens_per_dev;
  const W = req.working_days_per_month;

  const tokensIn = N * D * req.input_ratio * W * (1 - req.cache_hit_ratio);
  const tokensOut = N * D * req.output_ratio * W;
  const cacheTokens = N * D * req.input_ratio * W * req.cache_hit_ratio;

  const discountedInput = applyPriceDiscount(model.input, req);
  const discountedOutput = applyPriceDiscount(model.output, req);
  const discountedCacheRead = applyPriceDiscount(model.cache_read ?? model.input, req);

  const inputCost = (tokensIn / 1_000_000) * discountedInput;
  const outputCost = (tokensOut / 1_000_000) * discountedOutput;
  const cacheReadCost = (cacheTokens / 1_000_000) * discountedCacheRead;
  const blendedUnitPrice =
    discountedInput * req.input_ratio * (1 - req.cache_hit_ratio)
    + discountedOutput * req.output_ratio
    + discountedCacheRead * req.input_ratio * req.cache_hit_ratio;

  const total = inputCost + outputCost + cacheReadCost;

  return {
    monthly_total_native: round2(total),
    breakdown: {
      input_cost: round2(inputCost),
      output_cost: round2(outputCost),
      cache_read_cost: round2(cacheReadCost),
    },
    model_name: model.model,
    unit_price_native: round4(blendedUnitPrice),
    unit_price_summary: `${formatUnitPrice(discountedInput, currency)} / ${formatUnitPrice(discountedOutput, currency)} per 1M`,
    assumptions: [
      `按模型 ${model.model} 计价`,
      `Input/Output ${(req.input_ratio * 100).toFixed(0)}/${(req.output_ratio * 100).toFixed(0)}`,
      `工作日 ${W} 天，缓存命中 ${(req.cache_hit_ratio * 100).toFixed(0)}%`,
      discountAssumption(req),
    ].filter(Boolean) as string[],
  };
}

function pickModel(data: PerTokenT, tier: QuoteRequestT["model_tier"]) {
  if (data.models.length === 1) return data.models[0];
  if (tier === "flagship_coding") {
    return [...data.models].sort((a, b) => b.input - a.input)[0];
  }
  if (tier === "lightweight") {
    return [...data.models].sort((a, b) => a.input - b.input)[0];
  }
  const sorted = [...data.models].sort((a, b) => a.input - b.input);
  return sorted[Math.floor(sorted.length / 2)];
}

function round2(n: number) {
  return Math.round(n * 100) / 100;
}

function round4(n: number) {
  return Math.round(n * 10000) / 10000;
}

function formatUnitPrice(value: number, currency: string) {
  const symbol = currency === "CNY" ? "¥" : currency === "USD" ? "$" : `${currency} `;
  return `${symbol}${Number.isInteger(value) ? value : Number(value.toFixed(4))}`;
}
