import type { vendors } from "@/lib/db/schema";
import { fetchPage } from "./playwright";
import { extractRelevant } from "./extract";
import { parsePricing } from "./llm-parse";
import { diffPricing } from "./diff";
import { decideApproval } from "./approval";
import { sanityCheck } from "./sanity";
import { insertScrapeRun, finalizeScrapeRun } from "@/lib/db/queries/scrape-runs";
import { getCurrentPlanByProduct, insertPricingPlan } from "@/lib/db/queries/pricing-plans";
import { insertPricePoint, getLatestPoint } from "@/lib/db/queries/price-points";
import { listProductsByVendor } from "@/lib/db/queries/products";
import { db } from "@/lib/db/client";
import { pricingPlans } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";

function getBillingModel(jsonb: unknown): string {
  return (jsonb as Record<string, unknown>).billing_model as string;
}

function getCurrency(jsonb: unknown): string {
  const j = jsonb as Record<string, unknown>;
  return (j.currency as string) ?? ((j.data as Record<string, unknown>)?.currency as string) ?? "USD";
}

export async function runVendorPipeline(
  vendor: typeof vendors.$inferSelect,
  opts?: { selector?: string },
) {
  const run = await insertScrapeRun({
    vendorId: vendor.id, url: vendor.pricingUrl ?? "", status: "success",
  });

  try {
    if (!vendor.pricingUrl) throw new Error("no pricing_url");
    const { html } = await fetchPage({ url: vendor.pricingUrl, selector: opts?.selector });
    const text = extractRelevant(html);
    const parsed = await parsePricing(text, vendor.slug, vendor.preferredParserModel);

    const jsonb = parsed.jsonb as Record<string, unknown>;
    if (jsonb.error) {
      await finalizeScrapeRun(run.id, {
        status: "parse_error", errorMessage: String(jsonb.error),
        llmModelUsed: parsed.model, llmInputTokens: parsed.tokens.input, llmOutputTokens: parsed.tokens.output,
      });
      return;
    }

    const products = await listProductsByVendor(vendor.id);
    if (products.length === 0) {
      await finalizeScrapeRun(run.id, { status: "schema_mismatch", errorMessage: "no products defined for vendor" });
      return;
    }

    const product = products[0];
    const planSlug = getBillingModel(parsed.jsonb);
    const previousPlan = await getCurrentPlanByProduct(product.id, planSlug);
    const previousPoint = previousPlan ? await getLatestPoint(previousPlan.id) : null;

    const sanity = sanityCheck(parsed.jsonb, previousPoint?.pricingJsonb ?? null);
    if (!sanity.ok) {
      await finalizeScrapeRun(run.id, { status: "anomaly", errorMessage: sanity.reason,
        llmModelUsed: parsed.model, llmInputTokens: parsed.tokens.input, llmOutputTokens: parsed.tokens.output });
      return;
    }

    const diff = previousPoint
      ? diffPricing(previousPoint.pricingJsonb, parsed.jsonb)
      : { changes: [], added: ["initial"], removed: [] };
    const approval = decideApproval(diff);
    const changesDetected = diff.changes.length + diff.added.length + diff.removed.length > 0;

    if (previousPlan && approval === "auto_approved" && changesDetected) {
      await db.update(pricingPlans)
        .set({ isCurrent: false, effectiveTo: new Date().toISOString().slice(0, 10) })
        .where(and(eq(pricingPlans.id, previousPlan.id)));
    }

    const newPlan = previousPlan && !changesDetected
      ? previousPlan
      : await insertPricingPlan({
          productId: product.id,
          slug: planSlug,
          name: previousPlan?.name ?? `Auto-imported ${planSlug}`,
          billingModel: getBillingModel(parsed.jsonb) as "per_token" | "per_seat_subscription" | "coding_plan_quota" | "hybrid",
          pricingJsonb: parsed.jsonb,
          currency: getCurrency(parsed.jsonb),
          effectiveFrom: new Date().toISOString().slice(0, 10),
          isCurrent: approval === "auto_approved",
          source: "auto_scrape",
          sourceUrl: vendor.pricingUrl,
          sourceScrapeRunId: run.id,
          approvalStatus: approval,
        });

    await insertPricePoint({
      pricingPlanId: newPlan.id,
      pricingJsonb: parsed.jsonb,
      diffFromPrev: diff,
      scrapeRunId: run.id,
    });

    await finalizeScrapeRun(run.id, {
      status: "success",
      llmModelUsed: parsed.model,
      llmInputTokens: parsed.tokens.input, llmOutputTokens: parsed.tokens.output,
      changesDetected,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    const status = msg.includes("captcha") ? "captcha"
      : msg.includes("JSON") || msg.includes("schema") ? "schema_mismatch"
      : "network_error";
    await finalizeScrapeRun(run.id, { status, errorMessage: msg });
  }
}
