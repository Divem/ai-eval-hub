import { db } from "@/lib/db/client";
import { pricingPlans, pricePoints, products, vendors } from "@/lib/db/schema";
import { and, desc, eq, ne } from "drizzle-orm";
import { notFound } from "next/navigation";
import { ApproveButtons } from "@/components/admin/approve-buttons";

export default async function StagingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let plan: typeof pricingPlans.$inferSelect | undefined;
  let product: typeof products.$inferSelect | undefined;
  let vendor: typeof vendors.$inferSelect | undefined;
  let previous: typeof pricingPlans.$inferSelect | undefined;
  let latestPoint: typeof pricePoints.$inferSelect | undefined;

  try {
    [plan] = await db.select().from(pricingPlans).where(eq(pricingPlans.id, id));
    if (!plan || plan.approvalStatus !== "pending") notFound();

    [product] = await db.select().from(products).where(eq(products.id, plan.productId));
    [vendor] = await db.select().from(vendors).where(eq(vendors.id, product.vendorId));

    [previous] = await db
      .select()
      .from(pricingPlans)
      .where(and(
        eq(pricingPlans.productId, plan.productId),
        eq(pricingPlans.slug, plan.slug),
        eq(pricingPlans.isCurrent, true),
        ne(pricingPlans.id, plan.id),
      ))
      .limit(1);

    [latestPoint] = await db
      .select()
      .from(pricePoints)
      .where(eq(pricePoints.pricingPlanId, plan.id))
      .orderBy(desc(pricePoints.capturedAt))
      .limit(1);
  } catch {
    notFound();
  }

  return (
    <div className="container mx-auto py-8 max-w-4xl">
      <h1 className="text-2xl font-bold mb-1">审批：{vendor.nameZh} · {product.name}</h1>
      <p className="text-sm text-muted-foreground mb-6">
        plan slug <span className="font-mono">{plan.slug}</span> · 生效日期 {plan.effectiveFrom}
      </p>
      <div className="grid grid-cols-2 gap-4 mb-6">
        <section className="border rounded p-4">
          <h2 className="font-semibold mb-2">当前生效价格</h2>
          <pre className="text-xs overflow-auto">
            {JSON.stringify(previous?.pricingJsonb ?? null, null, 2)}
          </pre>
        </section>
        <section className="border rounded p-4 bg-yellow-50 dark:bg-yellow-950/20">
          <h2 className="font-semibold mb-2">提议新价格</h2>
          <pre className="text-xs overflow-auto">
            {JSON.stringify(plan.pricingJsonb, null, 2)}
          </pre>
        </section>
      </div>
      <section className="mb-6">
        <h2 className="font-semibold mb-2">Diff（来自 price_points.diff_from_prev）</h2>
        <pre className="text-xs bg-muted p-3 rounded overflow-auto">
          {JSON.stringify(latestPoint?.diffFromPrev ?? {}, null, 2)}
        </pre>
      </section>
      <section className="mb-6 flex gap-4">
        {plan.sourceUrl && (
          <a href={plan.sourceUrl} target="_blank" rel="noopener" className="text-blue-600 underline">
            查看原始报价页 →
          </a>
        )}
        {vendor.pricingUrl && (
          <a href={vendor.pricingUrl} target="_blank" rel="noopener" className="text-blue-600 underline">
            厂商定价首页 →
          </a>
        )}
      </section>
      <ApproveButtons planId={plan.id} />
    </div>
  );
}
