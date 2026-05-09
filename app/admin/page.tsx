import { db } from "@/lib/db/client";
import { pricingPlans, products, scrapeRuns, vendors } from "@/lib/db/schema";
import { and, desc, eq } from "drizzle-orm";
import { unwrapPricingData } from "@/lib/quote/pricing-jsonb";
import { PricingSourceDrawer, type PricingSource } from "@/components/admin/pricing-source-drawer";
import { ManualPlanDrawer } from "@/components/admin/manual-form";
import { PricingPlanActions } from "@/components/admin/pricing-plan-actions";
import { parseAdminPricingFilters } from "@/lib/admin/pricing-filters";

export const dynamic = "force-dynamic";

type PricingRow = {
  planId: string;
  vendorName: string | null;
  vendorCategory: string | null;
  planName: string;
  planSlug: string;
  billingModel: string;
  pricingJsonb: unknown;
  currency: string;
  sourceUrl: string | null;
  notes: string | null;
  updatedAt: Date;
  confidence: string;
};

type SourceRow = {
  vendorSlug: string;
  vendorName: string;
  category: string;
  pricingUrl: string | null;
  source: string;
  sourceUrl: string | null;
  notes: string | null;
};

export default async function AdminPricingPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const filters = parseAdminPricingFilters(await (searchParams ?? Promise.resolve({})));
  let rows: PricingRow[] = [];
  let sources: PricingSource[] = [];
  let vendorOptions: Array<{ slug: string; name: string }> = [];
  try {
    const conditions = [eq(pricingPlans.isCurrent, true)];
    if (filters.vendor) conditions.push(eq(vendors.slug, filters.vendor));
    if (filters.billingModel) conditions.push(eq(pricingPlans.billingModel, filters.billingModel));

    rows = await db
      .select({
        planId: pricingPlans.id,
        vendorName: vendors.nameZh,
        vendorCategory: vendors.category,
        planName: pricingPlans.name,
        planSlug: pricingPlans.slug,
        billingModel: pricingPlans.billingModel,
        pricingJsonb: pricingPlans.pricingJsonb,
        currency: pricingPlans.currency,
        sourceUrl: pricingPlans.sourceUrl,
        notes: pricingPlans.notes,
        updatedAt: pricingPlans.updatedAt,
        confidence: pricingPlans.approvalStatus,
      })
      .from(pricingPlans)
      .innerJoin(products, eq(pricingPlans.productId, products.id))
      .innerJoin(vendors, eq(products.vendorId, vendors.id))
      .where(and(...conditions))
      .orderBy(desc(pricingPlans.updatedAt));

    const sourceRows: SourceRow[] = await db
      .select({
        vendorSlug: vendors.slug,
        vendorName: vendors.nameZh,
        category: vendors.category,
        pricingUrl: vendors.pricingUrl,
        source: pricingPlans.source,
        sourceUrl: pricingPlans.sourceUrl,
        notes: pricingPlans.notes,
      })
      .from(pricingPlans)
      .innerJoin(products, eq(pricingPlans.productId, products.id))
      .innerJoin(vendors, eq(products.vendorId, vendors.id))
      .where(eq(pricingPlans.isCurrent, true));

    const scrapeRows = await db
      .select({
        vendorSlug: vendors.slug,
        status: scrapeRuns.status,
        startedAt: scrapeRuns.startedAt,
        errorMessage: scrapeRuns.errorMessage,
      })
      .from(scrapeRuns)
      .innerJoin(vendors, eq(scrapeRuns.vendorId, vendors.id))
      .orderBy(desc(scrapeRuns.startedAt));

    const latestScrapeByVendor = new Map<string, typeof scrapeRows[number]>();
    for (const scrape of scrapeRows) {
      if (!latestScrapeByVendor.has(scrape.vendorSlug)) {
        latestScrapeByVendor.set(scrape.vendorSlug, scrape);
      }
    }

    const sourceMap = new Map<string, PricingSource>();
    for (const row of sourceRows) {
      const existing = sourceMap.get(row.vendorSlug);
      const scrape = latestScrapeByVendor.get(row.vendorSlug);
      if (existing) {
        existing.planCount += 1;
        if (isCustomPlan(row)) {
          existing.customPlanCount += 1;
        }
        if (!existing.sourceTypes.includes(row.source)) {
          existing.sourceTypes.push(row.source);
        }
        continue;
      }
      sourceMap.set(row.vendorSlug, {
        vendorSlug: row.vendorSlug,
        vendorName: row.vendorName,
        category: row.category,
        pricingUrl: row.pricingUrl,
        planCount: 1,
        latestScrapeAt: scrape?.startedAt.toISOString().slice(0, 10) ?? null,
        latestScrapeStatus: scrape?.status ?? null,
        latestScrapeError: scrape?.errorMessage ?? null,
        sourceTypes: [row.source],
        customPlanCount: isCustomPlan(row) ? 1 : 0,
      });
    }
    sources = [...sourceMap.values()].sort((a, b) => a.vendorName.localeCompare(b.vendorName, "zh-CN"));
    vendorOptions = sources.map((source) => ({ slug: source.vendorSlug, name: source.vendorName }));
  } catch {
    rows = [];
    sources = [];
    vendorOptions = [];
  }

  return (
    <div>
      <header className="flex flex-col justify-between gap-4 border-b px-6 py-10 md:flex-row md:items-end">
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.24em] text-muted-foreground">
            Pricing Table
          </div>
          <h1 className="mt-4 text-3xl font-bold">定价表</h1>
          <p className="mt-3 text-muted-foreground">
            汇总 16 家厂商的官方定价、手动维护和采集状态，作为前台成本计算的数据底账。
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <PricingSourceDrawer sources={sources} />
          <ManualPlanDrawer />
        </div>
      </header>

      <section className="flex flex-wrap items-center justify-between gap-4 border-b px-6 py-5 text-sm">
        <form action="/admin" className="flex flex-wrap items-center gap-3">
          <span className="text-muted-foreground">厂商筛选</span>
          <select name="vendor" defaultValue={filters.vendor ?? ""} className="h-10 border bg-background px-4">
            <option value="">全部厂商</option>
            {vendorOptions.map((vendor) => (
              <option key={vendor.slug} value={vendor.slug}>
                {vendor.name}
              </option>
            ))}
          </select>
          <span className="text-muted-foreground">计费类型</span>
          <select name="billing_model" defaultValue={filters.billingModel ?? ""} className="h-10 border bg-background px-4">
            <option value="">全部</option>
            <option value="per_token">Token 计费</option>
            <option value="per_seat_subscription">订阅制</option>
            <option value="coding_plan_quota">Coding Plan</option>
            <option value="hybrid">混合</option>
          </select>
          <button type="submit" className="h-10 border bg-slate-950 px-4 font-semibold text-white hover:bg-slate-800">
            应用筛选
          </button>
          {(filters.vendor || filters.billingModel) && (
            <a href="/admin" className="inline-flex h-10 items-center border px-4 font-semibold text-muted-foreground hover:bg-muted">
              清除
            </a>
          )}
        </form>
        <div className="text-muted-foreground">{rows.length} 条记录</div>
      </section>

      <section className="p-6">
        <div className="overflow-x-auto border">
          <table className="w-full min-w-[980px] border-collapse text-sm">
            <thead className="bg-muted/30">
              <tr className="border-b">
                <th className="px-4 py-3 text-left text-xs uppercase tracking-[0.14em] text-muted-foreground">厂商</th>
                <th className="px-4 py-3 text-left text-xs uppercase tracking-[0.14em] text-muted-foreground">Plan / 模型</th>
                <th className="px-4 py-3 text-left text-xs uppercase tracking-[0.14em] text-muted-foreground">类别</th>
                <th className="px-4 py-3 text-left text-xs uppercase tracking-[0.14em] text-muted-foreground">计费类型</th>
                <th className="px-4 py-3 text-left text-xs uppercase tracking-[0.14em] text-muted-foreground">单价摘要</th>
                <th className="px-4 py-3 text-left text-xs uppercase tracking-[0.14em] text-muted-foreground">币种</th>
                <th className="px-4 py-3 text-left text-xs uppercase tracking-[0.14em] text-muted-foreground">最近更新</th>
                <th className="px-4 py-3 text-left text-xs uppercase tracking-[0.14em] text-muted-foreground">置信度</th>
                <th className="px-4 py-3 text-left text-xs uppercase tracking-[0.14em] text-muted-foreground">操作</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.planId} className="border-b hover:bg-muted/35">
                  <td className="px-4 py-4">
                    <div className="font-medium">{row.vendorName}</div>
                    <div className="text-xs text-muted-foreground">{categoryLabel(row.vendorCategory)}</div>
                  </td>
                  <td className="px-4 py-4">
                    <div className="font-medium">{row.planName}</div>
                    <div className="font-mono text-xs text-muted-foreground">{row.planSlug}</div>
                  </td>
                  <td className="px-4 py-4 text-muted-foreground">{categoryLabel(row.vendorCategory)}</td>
                  <td className="px-4 py-4">{billingLabel(row.billingModel)}</td>
                  <td className="px-4 py-4 font-mono text-xs">{priceSummary(row.billingModel, row.pricingJsonb)}</td>
                  <td className="px-4 py-4">{row.currency}</td>
                  <td className="px-4 py-4 text-muted-foreground">{row.updatedAt.toISOString().slice(0, 10)}</td>
                  <td className="px-4 py-4">
                    <span className="border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
                      置信度 高
                    </span>
                  </td>
                  <td className="px-4 py-4">
                    <PricingPlanActions
                      plan={{
                        planId: row.planId,
                        planName: row.planName,
                        planSlug: row.planSlug,
                        billingModel: row.billingModel,
                        pricingJsonb: row.pricingJsonb,
                        currency: row.currency,
                        sourceUrl: row.sourceUrl,
                        notes: row.notes,
                      }}
                    />
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-muted-foreground">
                    暂无 pricing plans。请先执行 `pnpm seed:vendors` 或使用“新增方案”。
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function isCustomPlan(row: SourceRow) {
  if (row.source === "admin_override") return true;
  if (row.source !== "manual") return false;
  return row.notes !== "seeded initial v1 catalog";
}

function priceSummary(billingModel: string, pricingJsonb: unknown) {
  const data = unwrapPricingData(pricingJsonb, billingModel as never) as Record<string, unknown>;
  if (billingModel === "per_token") {
    const models = Array.isArray(data.models) ? data.models : [];
    const model = models[0] as Record<string, unknown> | undefined;
    return model ? `${model.input} / ${model.output} per 1M` : "-";
  }
  if (billingModel === "per_seat_subscription") {
    return `${data.monthly_per_seat} / 席 / 月`;
  }
  if (billingModel === "coding_plan_quota") {
    const includedTokens = typeof data.included_tokens === "number" ? data.included_tokens : 0;
    return `${data.monthly_price} / ${(includedTokens / 1_000_000).toFixed(0)}M tokens`;
  }
  return "custom";
}

function billingLabel(value: string) {
  return {
    per_token: "Token 计费",
    per_seat_subscription: "订阅制",
    coding_plan_quota: "Coding Plan",
    hybrid: "混合",
  }[value] ?? value;
}

function categoryLabel(value: string | null) {
  return {
    domestic_model: "国内模型",
    integrated_tool: "一体化工具",
    cloud_coding_plan: "云厂商套餐",
    aggregator: "中转聚合",
    overseas_model: "海外厂商",
  }[value ?? ""] ?? "-";
}
