import { notFound } from "next/navigation";
import { db } from "@/lib/db/client";
import { vendors, products, pricingPlans, pricePoints } from "@/lib/db/schema";
import { and, eq, asc } from "drizzle-orm";
import dynamic from "next/dynamic";
import { getLocale } from "next-intl/server";

const PriceHistoryChart = dynamic(() => import("@/components/vendor/price-history-chart").then((m) => m.PriceHistoryChart));

export default async function VendorPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const locale = await getLocale();
  const [vendor] = await db.select().from(vendors).where(eq(vendors.slug, slug));
  if (!vendor) notFound();

  const plans = await db
    .select({
      planId: pricingPlans.id,
      planName: pricingPlans.name,
      planSlug: pricingPlans.slug,
      productName: products.name,
      pricingJsonb: pricingPlans.pricingJsonb,
      currency: pricingPlans.currency,
      approvalStatus: pricingPlans.approvalStatus,
      sourceUrl: pricingPlans.sourceUrl,
      updatedAt: pricingPlans.updatedAt,
    })
    .from(pricingPlans)
    .innerJoin(products, eq(pricingPlans.productId, products.id))
    .where(and(
      eq(products.vendorId, vendor.id),
      eq(pricingPlans.isCurrent, true),
    ))
    .orderBy(asc(pricingPlans.name));

  const since = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
  const history: Record<string, { date: string; input?: number; output?: number; price?: number }[]> = {};
  for (const p of plans) {
    const points = await db
      .select()
      .from(pricePoints)
      .where(eq(pricePoints.pricingPlanId, p.planId))
      .orderBy(asc(pricePoints.capturedAt));
    history[p.planId] = points
      .filter((pt) => pt.capturedAt >= since)
      .map((pt) => {
        const pricing = pt.pricingJsonb as Record<string, unknown>;
        return {
          date: pt.capturedAt.toISOString().slice(0, 10),
          input: pricing?.input_per_mtok as number | undefined,
          output: pricing?.output_per_mtok as number | undefined,
          price: (pricing?.price_per_seat_per_month ?? pricing?.price_per_plan_per_month) as number | undefined,
        };
      });
  }

  const vendorName = locale === "en" ? vendor.nameEn : vendor.nameZh;

  return (
    <div className="container mx-auto py-8 max-w-5xl">
      <h1 className="text-3xl font-bold mb-2">{vendorName}</h1>
      <p className="text-muted-foreground mb-6">
        <a href={vendor.pricingUrl ?? "#"} target="_blank" rel="noopener" className="underline">
          {vendor.pricingUrl}
        </a>
      </p>
      {plans.map((p) => (
        <section key={p.planId} className="mb-8 border rounded p-4">
          <header className="flex justify-between items-baseline mb-3">
            <h2 className="text-xl font-semibold">
              {p.productName} · {p.planName}
            </h2>
            <span className="text-sm text-muted-foreground">
              更新于 {p.updatedAt.toLocaleDateString()} · 状态 {p.approvalStatus}
            </span>
          </header>
          <pre className="text-xs bg-muted p-3 rounded mb-3 overflow-auto">
            {JSON.stringify(p.pricingJsonb, null, 2)}
          </pre>
          {history[p.planId].length > 1 && (
            <PriceHistoryChart data={history[p.planId]} />
          )}
          {p.sourceUrl && (
            <a
              href={p.sourceUrl}
              target="_blank"
              rel="noopener"
              className="text-blue-600 text-sm underline"
            >
              原始报价页 →
            </a>
          )}
        </section>
      ))}
    </div>
  );
}
