import type { CodingPlanQuotaT, QuoteRequestT } from "@/lib/quote/schemas";
import { applyPriceDiscount, discountAssumption } from "./discount";

export function calcCodingPlanQuota(req: QuoteRequestT, data: CodingPlanQuotaT, _currency: string) {
  const teamTotal = req.team_size * req.daily_tokens_per_dev * req.working_days_per_month;
  const seats = data.seats_per_plan ?? 1;
  const plansNeeded = Math.ceil(req.team_size / seats);
  const monthlyPrice = applyPriceDiscount(data.monthly_price, req);
  const overagePerMillion = applyPriceDiscount(data.overage_per_million, req);
  const baseFee = plansNeeded * monthlyPrice;

  const totalIncluded = data.included_tokens * plansNeeded;
  const overage = Math.max(0, teamTotal - totalIncluded);
  const overageFee = (overage / 1_000_000) * overagePerMillion;

  return {
    monthly_total_native: Math.round((baseFee + overageFee) * 100) / 100,
    breakdown: {
      base_fee: baseFee,
      overage_fee: Math.round(overageFee * 100) / 100,
      plans_purchased: plansNeeded,
      tokens_used: teamTotal,
      tokens_included: totalIncluded,
    },
    assumptions: [
      `按配额方案：${plansNeeded} 个 plan × ${monthlyPrice}/月`,
      `每 plan 含 ${(data.included_tokens / 1_000_000).toFixed(1)}M token，超额 ${overagePerMillion}/1M`,
      `预估月用量 ${(teamTotal / 1_000_000).toFixed(1)}M token`,
      discountAssumption(req),
    ].filter(Boolean) as string[],
  };
}
