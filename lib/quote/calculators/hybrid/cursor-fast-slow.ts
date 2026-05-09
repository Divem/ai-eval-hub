import type { QuoteRequestT } from "@/lib/quote/schemas";
import { applyPriceDiscount, discountAssumption } from "../discount";

type CursorData = {
  base: { monthly_per_seat: number; fast_requests_included: number };
  overflow: { slow_unlimited: boolean; fast_overage_per_request: number };
};

export function calcCursorFastSlow(req: QuoteRequestT, data: CursorData) {
  const monthlyPerSeat = applyPriceDiscount(data.base.monthly_per_seat, req);
  const overagePerRequest = applyPriceDiscount(data.overflow.fast_overage_per_request, req);
  const baseFee = req.team_size * monthlyPerSeat;
  const dailyFastRequests = Math.round(req.daily_tokens_per_dev / 2700);
  const monthlyFastPerDev = dailyFastRequests * req.working_days_per_month;
  const overFast = Math.max(0, monthlyFastPerDev - data.base.fast_requests_included);
  const overageFee = req.team_size * overFast * overagePerRequest;

  return {
    monthly_total_native: Math.round((baseFee + overageFee) * 100) / 100,
    breakdown: { base_fee: baseFee, overage_fee: Math.round(overageFee * 100) / 100 },
    assumptions: [
      `订阅 ${monthlyPerSeat}/seat，含 ${data.base.fast_requests_included} fast req`,
      `估算 ${dailyFastRequests} fast req/day（按 2700 token/req 折算）`,
      data.overflow.slow_unlimited ? `超额走 slow 不限量` : ``,
      discountAssumption(req),
    ].filter(Boolean) as string[],
  };
}
