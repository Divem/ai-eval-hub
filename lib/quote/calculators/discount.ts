import type { QuoteRequestT } from "@/lib/quote/schemas";

export function priceDiscountRate(req: QuoteRequestT) {
  return req.price_discount_rate ?? 1;
}

export function applyPriceDiscount(value: number, req: QuoteRequestT) {
  return value * priceDiscountRate(req);
}

export function discountAssumption(req: QuoteRequestT) {
  const rate = priceDiscountRate(req);
  if (rate >= 1) return null;
  return `价格折扣 ${(rate * 100).toFixed(0)}%`;
}
