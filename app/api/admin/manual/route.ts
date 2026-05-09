import { NextRequest, NextResponse } from "next/server";
import { getVendorBySlug } from "@/lib/db/queries/vendors";
import { getProductBySlug, insertProduct } from "@/lib/db/queries/products";
import { insertPricingPlan } from "@/lib/db/queries/pricing-plans";
import { insertPricePoint } from "@/lib/db/queries/price-points";
import { wrapPricingJsonb } from "@/lib/quote/pricing-jsonb";
import { PricingJsonbSchema } from "@/lib/quote/schemas";
import { z } from "zod";

const Body = z.object({
  vendor_slug: z.string(),
  product_slug: z.string(),
  product_name: z.string().optional(),
  plan_slug: z.string(),
  plan_name: z.string().optional(),
  billing_model: z.enum(["per_token", "per_seat_subscription", "coding_plan_quota", "hybrid"]),
  pricing_jsonb: z.unknown(),
  currency: z.string().length(3),
  effective_from: z.string().optional(),
  source_url: z.string().url().optional().or(z.literal("")),
  notes: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.message }, { status: 400 });

  const v = await getVendorBySlug(parsed.data.vendor_slug);
  if (!v) return NextResponse.json({ error: "vendor not found" }, { status: 404 });

  const existingProduct = await getProductBySlug(v.id, parsed.data.product_slug);
  const p = existingProduct ?? await insertProduct({
    vendorId: v.id,
    slug: parsed.data.product_slug,
    name: parsed.data.product_name || parsed.data.product_slug,
    type: productTypeForBillingModel(parsed.data.billing_model),
    productUrl: parsed.data.source_url || v.pricingUrl,
  });

  const pricingJsonb = wrapPricingJsonb(
    parsed.data.pricing_jsonb,
    parsed.data.billing_model,
    parsed.data.currency,
  );
  const checked = PricingJsonbSchema.safeParse(pricingJsonb);
  if (!checked.success) {
    return NextResponse.json({ error: checked.error.message }, { status: 400 });
  }

  const plan = await insertPricingPlan({
    productId: p.id,
    slug: parsed.data.plan_slug,
    name: parsed.data.plan_name || parsed.data.plan_slug,
    billingModel: parsed.data.billing_model,
    pricingJsonb: checked.data,
    currency: parsed.data.currency,
    effectiveFrom: parsed.data.effective_from || new Date().toISOString().slice(0, 10),
    isCurrent: true,
    source: "manual",
    sourceUrl: parsed.data.source_url || null,
    approvalStatus: "approved",
    notes: parsed.data.notes || null,
  });
  await insertPricePoint({
    pricingPlanId: plan.id,
    pricingJsonb: checked.data,
    diffFromPrev: { added: ["manual"], removed: [], changes: [] },
  });

  return NextResponse.json({ id: plan.id });
}

function productTypeForBillingModel(value: z.infer<typeof Body>["billing_model"]) {
  return {
    per_token: "model_api",
    per_seat_subscription: "saas_subscription",
    coding_plan_quota: "coding_plan",
    hybrid: "hybrid",
  }[value] as "model_api" | "saas_subscription" | "coding_plan" | "hybrid";
}
