import { listCurrentPlans } from "@/lib/db/queries/pricing-plans";
import { getLatestPoint } from "@/lib/db/queries/price-points";
import { getLatestFxRates, convertCurrency } from "@/lib/quote/fx";
import { calcPerToken } from "@/lib/quote/calculators/per-token";
import { calcPerSeat } from "@/lib/quote/calculators/per-seat-subscription";
import { calcCodingPlanQuota } from "@/lib/quote/calculators/coding-plan-quota";
import { calcHybrid } from "@/lib/quote/calculators/hybrid";
import { calcConfidence, freshnessDays } from "@/lib/quote/confidence";
import type { QuoteRequestT, QuoteResultT } from "@/lib/quote/schemas";

export async function runQuote(req: QuoteRequestT): Promise<QuoteResultT[]> {
  const plans = await listCurrentPlans();
  const fx = await getLatestFxRates();
  if (!fx) throw new Error("no fx rates available");

  // Parallel fetch latest points to avoid N+1
  const latestPoints = await Promise.all(
    plans.map((row) => getLatestPoint(row.plan.id)),
  );

  const results: QuoteResultT[] = [];
  for (let i = 0; i < plans.length; i++) {
    const { plan, product, vendor } = plans[i];
    let calcOut: { monthly_total_native: number; breakdown: Record<string, number>; assumptions: string[]; confidence_hint?: "high" | "medium" | "low" };

    try {
      switch (plan.billingModel) {
        case "per_token":
          calcOut = calcPerToken(req, plan.pricingJsonb as never, plan.currency);
          break;
        case "per_seat_subscription":
          calcOut = calcPerSeat(req, plan.pricingJsonb as never, plan.currency);
          break;
        case "coding_plan_quota":
          calcOut = calcCodingPlanQuota(req, plan.pricingJsonb as never, plan.currency);
          break;
        case "hybrid":
          calcOut = calcHybrid(req, plan.pricingJsonb as never, plan.calcStrategy ?? null, plan.currency);
          break;
        default:
          continue;
      }
    } catch (e) {
      console.error(`calc failed for plan ${plan.id}:`, e);
      continue;
    }

    const latestPoint = latestPoints[i];
    const confidence = calcOut.confidence_hint ?? calcConfidence(plan, latestPoint?.capturedAt);

    const monthlyDisplay = convertCurrency(
      calcOut.monthly_total_native, plan.currency, req.display_currency, fx.rates,
    );

    results.push({
      pricing_plan_id: plan.id,
      vendor: { slug: vendor.slug, name_zh: vendor.nameZh, name_en: vendor.nameEn, category: vendor.category },
      product: { slug: product.slug, name: product.name, type: product.type },
      plan: { slug: plan.slug, name: plan.name, billing_model: plan.billingModel },
      monthly_total_native: calcOut.monthly_total_native,
      monthly_total_display: monthlyDisplay,
      native_currency: plan.currency,
      fx_rate_used: fx.rates[req.display_currency] / fx.rates[plan.currency],
      fx_rate_date: fx.date,
      breakdown: calcOut.breakdown,
      assumptions: calcOut.assumptions,
      confidence,
      data_freshness_days: freshnessDays(latestPoint?.capturedAt),
      source_url: plan.sourceUrl,
    });
  }

  results.sort((a, b) => a.monthly_total_display - b.monthly_total_display);
  return results;
}
