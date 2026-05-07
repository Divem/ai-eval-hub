import type { QuoteRequestT } from "@/lib/quote/schemas";
import { calcCursorFastSlow } from "./cursor-fast-slow";

export function calcHybrid(req: QuoteRequestT, data: any, strategy: string | null, _currency: string) {
  switch (strategy) {
    case "cursor-fast-slow":
      return { ...calcCursorFastSlow(req, data), confidence_hint: "medium" as const };
    default:
      const fallback = (data?.base?.monthly_per_seat ?? 0) * req.team_size;
      return {
        monthly_total_native: fallback,
        breakdown: { base_fee: fallback, overage_fee: 0 },
        assumptions: [`未识别策略 ${strategy}，按 base 估算（不含 overage）`],
        confidence_hint: "low" as const,
      };
  }
}
