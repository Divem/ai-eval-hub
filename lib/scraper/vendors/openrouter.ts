import type { vendors } from "@/lib/db/schema";
import { insertScrapeRun, finalizeScrapeRun } from "@/lib/db/queries/scrape-runs";
import { listProductsByVendor } from "@/lib/db/queries/products";
import { getCurrentPlanByProduct, insertPricingPlan } from "@/lib/db/queries/pricing-plans";
import { insertPricePoint, getLatestPoint } from "@/lib/db/queries/price-points";
import { diffPricing } from "../diff";
import { decideApproval } from "../approval";
import { sanityCheck } from "../sanity";
import { db } from "@/lib/db/client";
import { pricingPlans } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

type OpenRouterModel = {
  id: string;
  name: string;
  pricing: { prompt: string; completion: string };
};

export async function runPipeline(vendor: typeof vendors.$inferSelect) {
  const run = await insertScrapeRun({ vendorId: vendor.id, url: "https://openrouter.ai/api/v1/models", status: "success" });
  try {
    const res = await fetch("https://openrouter.ai/api/v1/models");
    const data = (await res.json()) as { data: OpenRouterModel[] };
    const models = data.data
      .filter((m) => /coder|opus|gpt|claude|deepseek/i.test(m.name))
      .slice(0, 20)
      .map((m) => ({
        model: m.id,
        input: Number(m.pricing.prompt) * 1_000_000,
        output: Number(m.pricing.completion) * 1_000_000,
        unit: "USD/1M tokens" as const,
      }));

    const pricingJsonb = { billing_model: "per_token", currency: "USD", data: { models } };
    const products = await listProductsByVendor(vendor.id);
    if (!products[0]) throw new Error("no product configured");

    const previousPlan = await getCurrentPlanByProduct(products[0].id, "per_token");
    const previousPoint = previousPlan ? await getLatestPoint(previousPlan.id) : null;
    const sanity = sanityCheck(pricingJsonb, previousPoint?.pricingJsonb ?? null);
    if (!sanity.ok) { await finalizeScrapeRun(run.id, { status: "anomaly", errorMessage: sanity.reason }); return; }

    const diff = previousPoint
      ? diffPricing(previousPoint.pricingJsonb, pricingJsonb)
      : { changes: [], added: ["initial"], removed: [] };
    const approval = decideApproval(diff);

    if (previousPlan && approval === "auto_approved") {
      await db.update(pricingPlans).set({ isCurrent: false, effectiveTo: new Date().toISOString().slice(0, 10) }).where(eq(pricingPlans.id, previousPlan.id));
    }

    const plan = await insertPricingPlan({
      productId: products[0].id,
      slug: "per_token",
      name: "OpenRouter aggregated models",
      billingModel: "per_token",
      pricingJsonb,
      currency: "USD",
      effectiveFrom: new Date().toISOString().slice(0, 10),
      isCurrent: approval === "auto_approved",
      source: "auto_scrape",
      sourceUrl: "https://openrouter.ai/api/v1/models",
      sourceScrapeRunId: run.id,
      approvalStatus: approval,
    });

    await insertPricePoint({ pricingPlanId: plan.id, pricingJsonb, diffFromPrev: diff, scrapeRunId: run.id });
    await finalizeScrapeRun(run.id, { status: "success", changesDetected: diff.changes.length > 0 });
  } catch (e) {
    await finalizeScrapeRun(run.id, { status: "network_error", errorMessage: String(e) });
  }
}
