import type { QuoteRequestT } from "@/lib/quote/schemas";
import { calcCursorFastSlow } from "./cursor-fast-slow";
import { applyPriceDiscount, discountAssumption } from "../discount";

export function calcHybrid(req: QuoteRequestT, data: Record<string, unknown>, strategy: string | null, _currency: string) {
  switch (strategy) {
    case "cursor-fast-slow":
      return { ...calcCursorFastSlow(req, data as Parameters<typeof calcCursorFastSlow>[1]), confidence_hint: "medium" as const };
    default:
      const base = (data as Record<string, unknown>).base as Record<string, unknown> | undefined;
      const monthlyPerSeat = applyPriceDiscount(typeof base?.monthly_per_seat === "number" ? base.monthly_per_seat : 0, req);
      const fallback = monthlyPerSeat * req.team_size;
      return {
        monthly_total_native: fallback,
        breakdown: { base_fee: fallback, overage_fee: 0 },
        assumptions: [`未识别策略 ${strategy}，按 base 估算（不含 overage）`, discountAssumption(req)].filter(Boolean) as string[],
        confidence_hint: "low" as const,
      };
  }
}
