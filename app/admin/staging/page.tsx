import Link from "next/link";
import { db } from "@/lib/db/client";
import { pricingPlans, products, vendors } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";

export const dynamic = "force-dynamic";

type RowT = {
  planId: string;
  planName: string;
  planSlug: string;
  vendorNameZh: string;
  vendorSlug: string;
  productName: string;
  effectiveFrom: string | null;
  sourceUrl: string | null;
  createdAt: Date;
};

export default async function StagingPage() {
  let rows: RowT[] = [];
  try {
    rows = await db
      .select({
        planId: pricingPlans.id,
        planName: pricingPlans.name,
        planSlug: pricingPlans.slug,
        vendorNameZh: vendors.nameZh,
        vendorSlug: vendors.slug,
        productName: products.name,
        effectiveFrom: pricingPlans.effectiveFrom,
        sourceUrl: pricingPlans.sourceUrl,
        createdAt: pricingPlans.createdAt,
      })
      .from(pricingPlans)
      .innerJoin(products, eq(pricingPlans.productId, products.id))
      .innerJoin(vendors, eq(products.vendorId, vendors.id))
      .where(eq(pricingPlans.approvalStatus, "pending"))
      .orderBy(desc(pricingPlans.createdAt));
  } catch {
    // DB 不可用时静默回退
  }

  return (
    <div>
      <header className="border-b px-6 py-10">
        <div className="text-xs font-semibold uppercase tracking-[0.24em] text-muted-foreground">
          Approval Queue
        </div>
        <h1 className="mt-4 text-3xl font-bold">待审批价格变动 ({rows.length})</h1>
      </header>
      <div className="p-6">
      <table className="w-full border-collapse border text-sm">
        <thead>
          <tr className="border-b">
            <th className="text-left p-2">Vendor</th>
            <th className="text-left p-2">Product / Plan</th>
            <th className="text-left p-2">生效日期</th>
            <th className="text-left p-2">报价页</th>
            <th className="text-left p-2">捕获时间</th>
            <th className="text-left p-2">操作</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.planId} className="border-b hover:bg-muted/50">
              <td className="p-2">{r.vendorNameZh}</td>
              <td className="p-2">
                {r.productName} · <span className="font-mono text-xs">{r.planSlug}</span>
              </td>
              <td className="p-2">{r.effectiveFrom}</td>
              <td className="p-2 truncate max-w-xs">
                {r.sourceUrl ? (
                  <a href={r.sourceUrl} target="_blank" rel="noopener" className="text-blue-600">
                    源页
                  </a>
                ) : "-"}
              </td>
              <td className="p-2 text-sm text-muted-foreground">
                {r.createdAt.toLocaleString()}
              </td>
              <td className="p-2">
                <Link href={`/admin/staging/${r.planId}`} className="text-blue-600 underline">
                  详情
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </div>
  );
}
