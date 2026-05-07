import { NextRequest, NextResponse } from "next/server";
import { getVendorBySlug } from "@/lib/db/queries/vendors";
import { getProductBySlug } from "@/lib/db/queries/products";
import { insertPricingPlan } from "@/lib/db/queries/pricing-plans";
import { z } from "zod";

const Body = z.object({
  vendor_slug: z.string(),
  product_slug: z.string(),
  plan_slug: z.string(),
  billing_model: z.enum(["per_token", "per_seat_subscription", "coding_plan_quota", "hybrid"]),
  pricing_jsonb: z.unknown(),
  currency: z.string().length(3),
});

export async function POST(req: NextRequest) {
  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.message }, { status: 400 });

  const v = await getVendorBySlug(parsed.data.vendor_slug);
  if (!v) return NextResponse.json({ error: "vendor not found" }, { status: 404 });

  const p = await getProductBySlug(v.id, parsed.data.product_slug);
  if (!p) return NextResponse.json({ error: "product not found" }, { status: 404 });

  const plan = await insertPricingPlan({
    productId: p.id,
    slug: parsed.data.plan_slug,
    name: parsed.data.plan_slug,
    billingModel: parsed.data.billing_model,
    pricingJsonb: parsed.data.pricing_jsonb,
    currency: parsed.data.currency,
    effectiveFrom: new Date().toISOString().slice(0, 10),
    isCurrent: true,
    source: "manual",
    approvalStatus: "approved",
  });

  return NextResponse.json({ id: plan.id });
}
