import type { PerSeatT, QuoteRequestT } from "@/lib/quote/schemas";

export function calcPerSeat(req: QuoteRequestT, data: PerSeatT, _currency: string) {
  const total = req.team_size * data.monthly_per_seat;
  return {
    monthly_total_native: total,
    breakdown: { base_fee: total },
    assumptions: [
      `按订阅模式：${req.team_size} 席位 × ${data.monthly_per_seat}/月`,
      `订阅含 quota 视为足量（v1 不计算超额）`,
    ],
  };
}
