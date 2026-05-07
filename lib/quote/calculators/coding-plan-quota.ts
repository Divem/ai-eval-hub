import type { CodingPlanQuotaT, QuoteRequestT } from "@/lib/quote/schemas";

export function calcCodingPlanQuota(req: QuoteRequestT, data: CodingPlanQuotaT, _currency: string) {
  const teamTotal = req.team_size * req.daily_tokens_per_dev * req.working_days_per_month;
  const seats = data.seats_per_plan ?? 1;
  const plansNeeded = Math.ceil(req.team_size / seats);
  const baseFee = plansNeeded * data.monthly_price;

  const totalIncluded = data.included_tokens * plansNeeded;
  const overage = Math.max(0, teamTotal - totalIncluded);
  const overageFee = (overage / 1_000_000) * data.overage_per_million;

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
      `按配额方案：${plansNeeded} 个 plan × ${data.monthly_price}/月`,
      `每 plan 含 ${(data.included_tokens / 1_000_000).toFixed(1)}M token，超额 ${data.overage_per_million}/1M`,
      `预估月用量 ${(teamTotal / 1_000_000).toFixed(1)}M token`,
    ],
  };
}
