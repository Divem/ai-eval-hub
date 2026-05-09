import type { PerSeatT, QuoteRequestT } from "@/lib/quote/schemas";
import { applyPriceDiscount, discountAssumption } from "./discount";

export function calcPerSeat(req: QuoteRequestT, data: PerSeatT, _currency: string) {
  const monthlyPerSeat = applyPriceDiscount(data.monthly_per_seat, req);
  const total = req.team_size * monthlyPerSeat;
  return {
    monthly_total_native: total,
    breakdown: { base_fee: total },
    assumptions: [
      `按订阅模式：${req.team_size} 席位 × ${monthlyPerSeat}/月`,
      `订阅含 quota 视为足量（v1 不计算超额）`,
      discountAssumption(req),
    ].filter(Boolean) as string[],
  };
}
