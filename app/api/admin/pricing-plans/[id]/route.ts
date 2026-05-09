import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { deletePricingPlan, updatePricingPlan } from "@/lib/db/queries/pricing-plans";
import { insertPricePoint } from "@/lib/db/queries/price-points";
import { PricingJsonbSchema } from "@/lib/quote/schemas";

const Body = z.object({
  name: z.string().min(1),
  slug: z.string().min(1),
  billing_model: z.enum(["per_token", "per_seat_subscription", "coding_plan_quota", "hybrid"]),
  pricing_jsonb: z.unknown(),
  currency: z.string().length(3),
  source_url: z.string().url().optional().or(z.literal("")),
  notes: z.string().optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.message }, { status: 400 });

  const pricingJsonb = PricingJsonbSchema.safeParse(parsed.data.pricing_jsonb);
  if (!pricingJsonb.success) {
    return NextResponse.json({ error: pricingJsonb.error.message }, { status: 400 });
  }

  if (pricingJsonb.data.billing_model !== parsed.data.billing_model) {
    return NextResponse.json({ error: "pricing_jsonb billing_model does not match billing_model" }, { status: 400 });
  }

  const { id } = await params;
  const plan = await updatePricingPlan(id, {
    name: parsed.data.name,
    slug: parsed.data.slug,
    billingModel: parsed.data.billing_model,
    pricingJsonb: pricingJsonb.data,
    currency: parsed.data.currency,
    sourceUrl: parsed.data.source_url || null,
    notes: parsed.data.notes || null,
    source: "admin_override",
  });
  if (!plan) return NextResponse.json({ error: "not found" }, { status: 404 });

  await insertPricePoint({
    pricingPlanId: plan.id,
    pricingJsonb: pricingJsonb.data,
    diffFromPrev: { added: ["admin_edit"], removed: [], changes: [] },
  });

  return NextResponse.json({ id: plan.id });
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const plan = await deletePricingPlan(id);
  if (!plan) return NextResponse.json({ error: "not found" }, { status: 404 });

  return NextResponse.json({ ok: true });
}
